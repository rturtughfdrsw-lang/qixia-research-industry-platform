package cn.qixia.platform;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@EnabledIfEnvironmentVariable(named="RUN_PG_TESTS", matches="true")
class EnterpriseFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired Users users;

    @Test
    void submissionReviewStaleEditAndWithdrawalUseDatabaseState() throws Exception {
        MockHttpSession editor = login(Role.EDITOR);
        MockHttpSession reviewer = login(Role.REVIEWER);
        String payload = """
                {"name":"测试企业-自动验收","sourceName":"回滚测试","isTestData":true,"longitude":118.96,"latitude":32.15}
                """;
        mvc.perform(get("/api/enterprises")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/enterprises").session(editor).header("Origin","https://other.invalid")
                .contentType("application/json").content(payload)).andExpect(status().isForbidden());
        String body = mvc.perform(post("/api/enterprises").session(editor).contentType("application/json").content(payload))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        long id = json.readTree(body).get("id").asLong();
        String resource = "/api/enterprises/" + id;
        assertThat(mapContains(editor,id)).isFalse();
        String approval = "{\"decision\":\"APPROVED\",\"version\":1}";
        mvc.perform(post(resource+"/review").session(editor).contentType("application/json").content(approval))
                .andExpect(status().isForbidden());
        mvc.perform(post(resource+"/review").session(reviewer).contentType("application/json").content(approval))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
        assertThat(mapContains(editor,id)).isTrue();
        mvc.perform(post(resource+"/review").session(reviewer).contentType("application/json").content(approval))
                .andExpect(status().isConflict());
        var revised = json.createObjectNode().put("name","测试企业-修订").put("sourceName","测试回访").put("version",1);
        mvc.perform(put(resource).session(editor).contentType("application/json").content(revised.toString()))
                .andExpect(status().isConflict());
        revised.put("version",2);
        mvc.perform(put(resource).session(editor).contentType("application/json").content(revised.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.isTestData").value(true));
        assertThat(mapContains(editor,id)).isFalse();
        mvc.perform(delete(resource).param("version","3").session(editor)).andExpect(status().isNoContent());
        mvc.perform(get(resource).session(editor)).andExpect(status().isNotFound());
    }

    @Test
    void administratorCanCreateAndDisableAnAccountWithAnExistingSession() throws Exception {
        MockHttpSession admin = login(Role.ADMIN);
        String username = "test-" + UUID.randomUUID();
        String password = UUID.randomUUID().toString();
        var user = json.createObjectNode().put("username",username).put("password",password)
                .put("displayName","测试录入员").put("role","EDITOR");
        String body = mvc.perform(post("/api/users").session(admin).contentType("application/json").content(user.toString()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("EDITOR"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist()).andReturn().getResponse().getContentAsString();
        long id = json.readTree(body).get("id").asLong();
        MockHttpSession editor = authenticate(username,password);
        mvc.perform(get("/api/users").session(editor)).andExpect(status().isForbidden());
        user.remove("password");
        user.put("active",false);
        mvc.perform(put("/api/users/"+id).session(admin).contentType("application/json").content(user.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/auth/me").session(editor)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users").session(admin)).andExpect(status().isOk());
    }

    private MockHttpSession login(Role role) throws Exception {
        String username = "test-" + UUID.randomUUID();
        String password = UUID.randomUUID().toString();
        users.save(null,new UserApi.UserInput(username,password,"测试用户",role,true),null);
        return authenticate(username,password);
    }

    private MockHttpSession authenticate(String username, String password) throws Exception {
        String credentials = json.createObjectNode().put("username",username).put("password",password).toString();
        var request = mvc.perform(post("/api/auth/login").contentType("application/json").content(credentials))
                .andExpect(status().isOk()).andReturn().getRequest();
        return (MockHttpSession) request.getSession(false);
    }

    private boolean mapContains(MockHttpSession session, long id) throws Exception {
        String body = mvc.perform(get("/api/map/enterprises").session(session)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        for (JsonNode point : json.readTree(body)) if (point.get("id").asLong() == id) return true;
        return false;
    }
}
