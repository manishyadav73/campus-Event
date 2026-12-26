package com.example.campus_portal;

import java.net.*;
import java.net.http.*;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiTest {
    @LocalServerPort int port;
    HttpClient client=HttpClient.newHttpClient();
    String event="""
        {"title":"Robotics","location":"Lab","category":"Tech","description":"Build a robot",
        "capacity":1,"imageUrl":"https://example.org/a","eventDate":"2099-04-20T12:00"}
        """;
    String call(String method,String path,String token,String body,int status) throws Exception {
        var r=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path))
            .header("Content-Type","application/json").method(method,HttpRequest.BodyPublishers.ofString(body));
        if(token!=null) r.header("Authorization","Bearer "+token);
        var res=client.send(r.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(status,res.statusCode(),method+path);
        return res.body();
    }
    String field(String json,String key) {
        return json.split("\""+key+"\":\"?")[1].split("[\",}]")[0];
    }
    String admin() throws Exception {
        return field(call("POST","/auth/login",null,"{\"email\":\"test@example.org\",\"password\":\"test-password\"}",200),"token");
    }
    @Test void authAndEdit() throws Exception {
        String data="{\"email\":\"alice@example.org\",\"password\":\"12345678\",\"role\":\"ADMIN\"}";
        call("POST","/events",null,event,401);
        String student=field(call("POST","/auth/signup",null,data,201),"token");
        call("POST","/auth/signup",null,data,409);
        call("POST","/auth/login",null,data.replace("1234","5678"),401);
        call("POST","/auth/login",null,data,200);
        call("POST","/events",student,event,403);
        String a=admin();
        call("POST","/events",a,"{}",400);
        String path="/events/"+field(call("POST","/events",a,event,201),"id");
        call("PUT",path,student,event,403);
        call("DELETE",path,student,"",403);
        call("PUT",path,a,event.replace("org/a","org/b"),200);
        assertTrue(call("GET",path,null,"",200).contains("org/b"));
        call("DELETE",path,a,"",204);
        call("GET",path,null,"",404);
    }
}
