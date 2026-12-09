package cn.qixia.platform;

import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class Users implements ApplicationRunner {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final String bootstrapUsername;
    private final String bootstrapPassword;
    private final String dummyHash = encoder.encode("invalid-account-placeholder");

    Users(JdbcTemplate db, @Value("${platform.admin-username}") String username,
          @Value("${platform.admin-password}") String password) {
        this.db = db;
        this.bootstrapUsername = username;
        this.bootstrapPassword = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        db.execute("LOCK TABLE app_user IN SHARE ROW EXCLUSIVE MODE");
        if (db.queryForObject("SELECT count(*) FROM app_user", Long.class) == 0) {
            if (!bootstrapUsername.matches("[a-zA-Z0-9_.-]{1,64}") || !validPassword(bootstrapPassword)) {
                throw new IllegalStateException("首次启动须设置 ADMIN_PASSWORD（至少 8 个字符，最多 72 字节）及合法的 ADMIN_USERNAME");
            }
            db.update("INSERT INTO app_user(username,password_hash,display_name,role_code) VALUES (?,?,?,'ADMIN')",
                    bootstrapUsername, encoder.encode(bootstrapPassword), "平台管理员");
        }
    }

    private static boolean validPassword(String value) {
        return value != null && !value.isBlank() && value.length() >= 8 && value.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    static Account read(ResultSet rs, int row) throws SQLException {
        return new Account(rs.getLong("id"), rs.getString("username"), rs.getString("display_name"),
                Role.valueOf(rs.getString("role_code")), rs.getBoolean("active"));
    }

    Account active(long id) {
        return db.query("SELECT * FROM app_user WHERE id=? AND active", Users::read, id).stream().findFirst().orElse(null);
    }

    Account login(String username, String password) {
        record Credential(Account user, String hash) {}
        var account = db.query("SELECT * FROM app_user WHERE username=? AND active",
                (rs,i) -> new Credential(read(rs,i), rs.getString("password_hash")), username)
                .stream().findFirst().orElse(null);
        boolean matches = validPassword(password) && encoder.matches(password, account == null ? dummyHash : account.hash());
        if (!matches || account == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "用户名或密码错误");
        return account.user();
    }

    List<Account> list() {
        return db.query("SELECT * FROM app_user ORDER BY id", Users::read);
    }

    @Transactional
    public Account save(Long id, UserApi.UserInput input, Account actor) {
        if (id == null && input.username() == null) throw invalid("请填写用户名");
        if ((id == null || input.password() != null) && !validPassword(input.password())) throw invalid("密码至少 8 个字符，最多 72 字节");
        if (id == null) {
            return db.queryForObject("""
                    INSERT INTO app_user(username, password_hash, display_name, role_code, active)
                    VALUES (?,?,?,?,?) RETURNING *
                    """, Users::read, input.username(), encoder.encode(input.password()), input.displayName().strip(),
                    input.role().name(), input.active() == null || input.active());
        }
        db.execute("LOCK TABLE app_user IN SHARE ROW EXCLUSIVE MODE");
        Account currentActor = active(actor.id());
        if (currentActor == null || currentActor.role() != Role.ADMIN) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "需要管理员权限");
        if (actor.id() == id && (Boolean.FALSE.equals(input.active()) || input.role() != Role.ADMIN)) {
            throw invalid("当前管理员不能停用自己或移除自己的管理员角色");
        }
        var updated = db.query("""
                UPDATE app_user SET username=coalesce(?, username), display_name=?, role_code=?,
                active=coalesce(?, active), password_hash=coalesce(?, password_hash) WHERE id=? RETURNING *
                """, Users::read, input.username(), input.displayName().strip(), input.role().name(), input.active(),
                input.password() == null ? null : encoder.encode(input.password()), id);
        return updated.stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "用户不存在"));
    }

    private ResponseStatusException invalid(String reason) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
    }
}
