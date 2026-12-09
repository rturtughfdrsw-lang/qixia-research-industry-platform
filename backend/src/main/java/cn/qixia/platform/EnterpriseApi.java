package cn.qixia.platform;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

enum Status { PENDING, APPROVED, REJECTED }

record Enterprise(long id, String name, String creditCode, String address, String district, String industry,
                  Double longitude, Double latitude, String description, String sourceName, boolean isTestData,
                  Status status, int version, OffsetDateTime updatedAt, String reviewComment) {}

record EnterpriseInput(@NotBlank @Size(max=200) String name,
                       @Pattern(regexp="(?:[A-Z0-9]{18})?") String creditCode,
                       @Size(max=500) String address, @Size(max=100) String district, @Size(max=100) String industry,
                       @DecimalMin("-180") @DecimalMax("180") Double longitude,
                       @DecimalMin("-90") @DecimalMax("90") Double latitude,
                       @Size(max=4000) String description, @NotBlank @Size(max=200) String sourceName,
                       Boolean isTestData, @Positive Integer version) {
    @AssertTrue(message="经纬度必须成对填写")
    public boolean isCoordinatePair() { return (longitude == null) == (latitude == null); }
}

record ReviewInput(@NotNull Status decision, @Size(max=1000) String comment, @Positive @NotNull Integer version) {}

@RestController
@RequestMapping("/api")
class EnterpriseApi {
    private final Enterprises enterprises;
    EnterpriseApi(Enterprises enterprises) { this.enterprises = enterprises; }

    @GetMapping("/enterprises")
    List<Enterprise> list(@RequestParam(defaultValue="") String q, @RequestParam(required=false) Status status) {
        return enterprises.list(q, status);
    }

    @GetMapping("/enterprises/{id}")
    Enterprise get(@PathVariable long id) { return enterprises.get(id); }

    @GetMapping("/map/enterprises")
    List<Enterprise> map() { return enterprises.map(); }

    @PostMapping("/enterprises")
    @ResponseStatus(HttpStatus.CREATED)
    Enterprise create(@Valid @RequestBody EnterpriseInput input, HttpServletRequest request) {
        return enterprises.create(input, Access.require(request, Role.EDITOR));
    }

    @PutMapping("/enterprises/{id}")
    Enterprise update(@PathVariable long id, @Valid @RequestBody EnterpriseInput input, HttpServletRequest request) {
        Account actor = Access.require(request, Role.EDITOR);
        if (input.version() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请提供记录版本");
        return enterprises.update(id, input, actor);
    }

    @DeleteMapping("/enterprises/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id, @RequestParam int version, HttpServletRequest request) {
        Access.require(request, Role.EDITOR);
        enterprises.delete(id, version);
    }

    @PostMapping("/enterprises/{id}/review")
    Enterprise review(@PathVariable long id, @Valid @RequestBody ReviewInput input, HttpServletRequest request) {
        return enterprises.review(id, input, Access.require(request, Role.REVIEWER));
    }
}
