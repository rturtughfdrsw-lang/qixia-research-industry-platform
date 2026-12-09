package cn.qixia.platform;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class UserApi {
    record Credentials(@NotBlank @Size(max=64) String username, @NotBlank @Size(max=72) String password) {}
    record UserInput(@Pattern(regexp="[a-zA-Z0-9_.-]{1,64}") String username, String password,
                     @NotBlank @Size(max=100) String displayName, @NotNull Role role, Boolean active) {}
    private final Users users;
    UserApi(Users users) { this.users = users; }

    @PublicApi
    @PostMapping("/auth/login")
    Account login(@Valid @RequestBody Credentials input, HttpServletRequest request) {
        Account account = users.login(input.username(), input.password());
        var oldSession = request.getSession(false);
        if (oldSession != null) oldSession.invalidate();
        request.getSession(true).setAttribute(Access.SESSION_ID, account.id());
        return account;
    }

    @GetMapping("/auth/me")
    Account me(HttpServletRequest request) { return Access.require(request); }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) { request.getSession(false).invalidate(); }

    @GetMapping("/users")
    List<Account> list(HttpServletRequest request) {
        Access.require(request, Role.ADMIN);
        return users.list();
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    Account create(@Valid @RequestBody UserInput input, HttpServletRequest request) {
        return users.save(null, input, Access.require(request, Role.ADMIN));
    }

    @PutMapping("/users/{id}")
    Account update(@PathVariable long id, @Valid @RequestBody UserInput input, HttpServletRequest request) {
        return users.save(id, input, Access.require(request, Role.ADMIN));
    }
}
