package com.example.campus_portal;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Entity
class Account {
    @Id @GeneratedValue Long id;
    @Column(unique=true, nullable=false) String email;
    String hash;
    String role;
    boolean demo;
    protected Account() {}
    Account(String email,String hash,String role,boolean demo) {
        this.email=email;
        this.hash=hash;
        this.role=role;
        this.demo=demo;
    }
}
interface Accounts extends JpaRepository<Account,Long> {
    Optional<Account> findByEmail(String email);
}

@RestController
class Auth {
    private final Accounts accounts;
    private final BCryptPasswordEncoder passwords;
    private final JwtEncoder encoder;
    Auth(Accounts accounts, BCryptPasswordEncoder passwords, JwtEncoder encoder) {
        this.accounts=accounts;
        this.passwords=passwords;
        this.encoder=encoder;
    }

    @Bean ApplicationRunner admin(@Value("${app.admin}") String email,@Value("${app.password}") String password) {
        return args -> {
            if (email.isBlank()) return;
            if (password.length()<12) throw new IllegalArgumentException("Set ADMIN_PASSWORD with at least 12 characters");
            String id=email.toLowerCase(Locale.ROOT);
            var a=accounts.findByEmail(id).orElse(new Account(id,null,"ADMIN",false));
            if (!"ADMIN".equals(a.role) || a.demo) throw new IllegalStateException("Admin identity already used");
            if (a.hash==null || !passwords.matches(password,a.hash)) {
                a.hash=passwords.encode(password);
                accounts.save(a);
            }
        };
    }

    record Credentials(@NotBlank @Email @Size(max=180) String email,
                       @NotBlank @Size(min=8,max=72) String password) {
        String identity() {return email.toLowerCase(Locale.ROOT);}
    }
    record Session(String token,String role,boolean demo) {}

    @PostMapping("/auth/signup") @ResponseStatus(CREATED)
    Session signup(@Valid @RequestBody Credentials c) {
        checkLength(c);
        if (accounts.findByEmail(c.identity()).isPresent()) throw new ResponseStatusException(CONFLICT,"Email already in use");
        return issue(accounts.save(new Account(c.identity(),passwords.encode(c.password()),"STUDENT",false)));
    }

    @PostMapping("/auth/login")
    Session login(@Valid @RequestBody Credentials c) {
        checkLength(c);
        return issue(accounts.findByEmail(c.identity())
            .filter(a -> !a.demo && passwords.matches(c.password(),a.hash))
            .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED,"Incorrect email or password")));
    }

    private void checkLength(Credentials c) {
        if(c.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(BAD_REQUEST,"Password exceeds 72 bytes");
    }

    @PostMapping("/auth/demo/{role}")
    Session demo(@PathVariable String role) {
        if(!Set.of("ADMIN","STUDENT").contains(role)) throw new ResponseStatusException(BAD_REQUEST);
        return issue(accounts.save(new Account(UUID.randomUUID()+"@demo.invalid",null,role,true)));
    }

    private Session issue(Account a) {
        var now=Instant.now();
        var claims=JwtClaimsSet.builder().subject(a.id.toString()).issuedAt(now).expiresAt(now.plusSeconds(3600))
            .claim("scope",a.role).claim("demo",a.demo).build();
        var header=JwsHeader.with(MacAlgorithm.HS256).build();
        return new Session(encoder.encode(JwtEncoderParameters.from(header,claims)).getTokenValue(),a.role,a.demo);
    }
}
