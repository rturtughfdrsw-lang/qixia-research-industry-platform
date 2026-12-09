package cn.qixia.platform;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

record Account(long id, String username, String displayName, Role role, boolean active) {}
enum Role { ADMIN, EDITOR, REVIEWER }

class Access {
    static final String SESSION_ID = "qx.accountId";
    static final String ACTOR = "qx.actor";

    static Account require(HttpServletRequest request, Role... allowed) {
        Account actor = (Account) request.getAttribute(ACTOR);
        if (actor == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
        if (allowed.length > 0 && actor.role() != Role.ADMIN && !Arrays.asList(allowed).contains(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "当前角色无此操作权限");
        }
        return actor;
    }
}
