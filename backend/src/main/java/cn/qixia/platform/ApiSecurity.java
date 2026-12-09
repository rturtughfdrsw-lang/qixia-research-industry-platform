package cn.qixia.platform;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.net.URI;
import java.util.Set;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.server.ResponseStatusException;

@Configuration
class ApiSecurity implements WebMvcConfigurer, HandlerInterceptor {
    private final Users users;
    ApiSecurity(Users users) { this.users = users; }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/**");
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        response.setHeader("Cache-Control", "no-store");
        if (!Set.of("GET", "HEAD", "OPTIONS").contains(request.getMethod())) {
            String origin = request.getHeader("Origin");
            if ("cross-site".equals(request.getHeader("Sec-Fetch-Site")) ||
                    (origin != null && !sameOrigin(request, origin))) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "请求来源不匹配");
            }
        }
        if (handler instanceof HandlerMethod method && method.getMethod().isAnnotationPresent(PublicApi.class)) return true;
        var session = request.getSession(false);
        if (session != null && session.getAttribute(Access.SESSION_ID) instanceof Long id) {
            Account account = users.active(id);
            if (account != null) {
                request.setAttribute(Access.ACTOR, account);
                return true;
            }
            session.invalidate();
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
    }

    private boolean sameOrigin(HttpServletRequest request, String origin) {
        try {
            URI uri = URI.create(origin);
            return request.getScheme().equalsIgnoreCase(uri.getScheme())
                    && request.getHeader("Host").equalsIgnoreCase(uri.getRawAuthority());
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
