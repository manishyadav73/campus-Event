package com.example.campus_portal;

import java.util.*;
import java.time.Instant;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;

@Configuration
class Security {
    @Bean BCryptPasswordEncoder passwords() { return new BCryptPasswordEncoder(); }

    @Bean SecretKeySpec key(@Value("${app.key}") String secret) {
        if (secret.length() < 32) throw new IllegalArgumentException("Set a random JWT_SECRET of at least 32 characters");
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Bean JwtDecoder decoder(SecretKeySpec key) { return NimbusJwtDecoder.withSecretKey(key).build(); }
    @Bean JwtEncoder encoder(SecretKeySpec key) { return NimbusJwtEncoder.withSecretKey(key).build(); }

    @Bean SecurityFilterChain chain(HttpSecurity http, @Value("${app.origin}") String origin) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS"));
        cors.setAllowedHeaders(List.of("Content-Type","Authorization"));
        return http.cors(c -> c.configurationSource(request -> cors))
            .csrf(c -> c.disable()) // Only explicit bearer tokens, no cookie authentication
            .sessionManagement(c -> c.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.POST, "/auth/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/health","/events","/events/*").permitAll()
                .requestMatchers("/passes","/events/*/register").hasAuthority("SCOPE_STUDENT")
                .requestMatchers("/events","/events/**").hasAuthority("SCOPE_ADMIN")
                .anyRequest().denyAll())
            .oauth2ResourceServer(s -> s.jwt(j -> {})).build();
    }
}
