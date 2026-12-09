package cn.qixia.platform;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class Enterprises {
    private final JdbcTemplate db;
    private static final String SELECT = """
            SELECT e.*, s.source_name, r.comment AS review_comment
            FROM enterprise e
            LEFT JOIN LATERAL (
                SELECT source_name FROM enterprise_source
                WHERE enterprise_id=e.id ORDER BY id DESC LIMIT 1
            ) s ON true
            LEFT JOIN enterprise_review r ON r.enterprise_id=e.id AND r.enterprise_version=e.version
            WHERE NOT e.deleted
            """;
    private static final String ORDER = " ORDER BY e.updated_at DESC, e.id DESC";
    Enterprises(JdbcTemplate db) { this.db = db; }

    List<Enterprise> list(String q, Status status) {
        String query = SELECT + " AND strpos(lower(concat_ws(' ',e.name,e.credit_code,e.industry,e.district)), lower(?)) > 0";
        if (status == null) return db.query(query + ORDER, this::read, q.strip());
        return db.query(query + " AND e.status=?" + ORDER, this::read, q.strip(), status.name());
    }

    List<Enterprise> map() {
        return db.query(SELECT + " AND e.status='APPROVED' AND e.longitude IS NOT NULL AND e.latitude IS NOT NULL" + ORDER, this::read);
    }

    Enterprise get(long id) {
        return db.query(SELECT + " AND e.id=?", this::read, id).stream().findFirst().orElseThrow(Enterprises::missing);
    }

    private Enterprise read(ResultSet rs, int row) throws SQLException {
        return new Enterprise(rs.getLong("id"), rs.getString("name"), rs.getString("credit_code"),
                rs.getString("address"), rs.getString("district"), rs.getString("industry"),
                rs.getObject("longitude", Double.class), rs.getObject("latitude", Double.class), rs.getString("description"),
                rs.getString("source_name"), rs.getBoolean("is_test_data"), Status.valueOf(rs.getString("status")),
                rs.getInt("version"), rs.getObject("updated_at", OffsetDateTime.class), rs.getString("review_comment"));
    }

    @Transactional
    public Enterprise create(EnterpriseInput input, Account actor) {
        long id = db.queryForObject("""
                INSERT INTO enterprise(name,credit_code,address,district,industry,longitude,latitude,description,is_test_data,status,created_by)
                VALUES (?,nullif(?,''),?,?,?,?,?,?,?,'PENDING',?) RETURNING id
                """, Long.class, input.name().strip(), input.creditCode(), input.address(), input.district(), input.industry(),
                input.longitude(), input.latitude(), input.description(), Boolean.TRUE.equals(input.isTestData()), actor.id());
        addSource(id, input.sourceName(), actor.id());
        return get(id);
    }

    @Transactional
    public Enterprise update(long id, EnterpriseInput input, Account actor) {
        lock(id, input.version());
        db.update("""
                UPDATE enterprise SET name=?,credit_code=nullif(?,''),address=?,district=?,industry=?,longitude=?,latitude=?,
                description=?,is_test_data=coalesce(?,is_test_data),status='PENDING',version=version+1,updated_at=now()
                WHERE id=?
                """, input.name().strip(), input.creditCode(), input.address(), input.district(), input.industry(),
                input.longitude(), input.latitude(), input.description(), input.isTestData(), id);
        addSource(id, input.sourceName(), actor.id());
        return get(id);
    }

    private void addSource(long id, String sourceName, long actorId) {
        db.update("INSERT INTO enterprise_source(enterprise_id,source_name,recorded_by) VALUES (?,?,?)", id, sourceName.strip(), actorId);
    }

    @Transactional
    public Enterprise review(long id, ReviewInput input, Account actor) {
        if (input.decision() == Status.PENDING) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "审核结论须为通过或退回");
        if (input.decision() == Status.REJECTED && (input.comment() == null || input.comment().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "退回时请填写原因");
        }
        Status status = lock(id, input.version());
        if (status != Status.PENDING) throw new ResponseStatusException(HttpStatus.CONFLICT, "该记录已审核");
        db.update("UPDATE enterprise SET status=?, version=version+1, updated_at=now() WHERE id=?", input.decision().name(), id);
        db.update("""
                INSERT INTO enterprise_review(enterprise_id,decision,comment,reviewed_by,enterprise_version)
                VALUES (?,?,?,?,?)
                """, id, input.decision().name(), input.comment(), actor.id(), input.version()+1);
        return get(id);
    }

    @Transactional
    public void delete(long id, int version) {
        lock(id, version);
        db.update("UPDATE enterprise SET deleted=true,version=version+1,updated_at=now() WHERE id=?", id);
    }

    private Status lock(long id, int expectedVersion) {
        return db.query("SELECT status,version FROM enterprise WHERE id=? AND NOT deleted FOR UPDATE", rs -> {
            if (!rs.next()) throw missing();
            if (rs.getInt("version") != expectedVersion) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "记录已更新，请刷新后重试");
            }
            return Status.valueOf(rs.getString("status"));
        }, id);
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "企业记录不存在");
    }
}
