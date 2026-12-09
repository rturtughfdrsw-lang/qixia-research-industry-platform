package cn.qixia.platform;

import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class EnterpriseValidationTest {
    @Test
    void requiresCompleteCoordinatesWithinGeographicBounds() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertThat(validator.validate(entry(118.96, null))).isNotEmpty();
            assertThat(validator.validate(entry(118.96, 91.0))).isNotEmpty();
            assertThat(validator.validate(entry(118.96, 32.15))).isEmpty();
            assertThat(validator.validate(entry(null, null))).isEmpty();
        }
    }

    private EnterpriseInput entry(Double longitude, Double latitude) {
        return new EnterpriseInput("测试企业", null, null, null, null, longitude, latitude, null, "自动化测试", true, null);
    }
}
