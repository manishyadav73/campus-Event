package com.example.campus_portal;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.time.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

record EventInput(@NotBlank @Size(max=90) String title,
    @NotBlank @Size(max=1500) String description,@NotBlank @Size(max=90) String location,
    @NotNull LocalDateTime eventDate,
    @Size(max=500) @Pattern(regexp="(|https://[^ ]+)") String imageUrl,
    @NotBlank @Pattern(regexp="Tech|Arts|Sports|Career|Community") String category,
    @NotNull @Min(1) @Max(5000) Integer capacity) {}

@Entity
class Event {
    @Id @GeneratedValue public Long id;
    public String title,location,category;
    @Column(length=1500) public String description;
    @Column(length=500) public String imageUrl;
    public LocalDateTime eventDate;
    public int capacity, booked;
    public boolean seed;
    @com.fasterxml.jackson.annotation.JsonIgnore Long demoOwner;

    void apply(EventInput i) {
        if(i.capacity()<booked) throw new ResponseStatusException(CONFLICT,"Capacity below registrations");
        title=i.title();
        description=i.description();
        location=i.location();
        eventDate=i.eventDate();
        category=i.category();
        capacity=i.capacity();
        imageUrl=i.imageUrl();
    }
}

interface Schedule extends JpaRepository<Event,Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Event e where e.id = ?1")
    Optional<Event> locked(Long id);
    List<Event> findByDemoOwnerIsNullOrDemoOwnerOrderByEventDate(Long owner);
}

@RestController
@Transactional
class Events {
    private final Schedule schedule;
    Events(Schedule schedule) { this.schedule=schedule; }

    @GetMapping("/health") Map<String,String> health() {return Map.of("status","up");}

    private Long owner(Jwt jwt) {
        return jwt!=null && Boolean.TRUE.equals(jwt.getClaim("demo")) ? Long.valueOf(jwt.getSubject()) : -1L;
    }

    @GetMapping("/events") List<Event> all(@AuthenticationPrincipal Jwt jwt) {
        return schedule.findByDemoOwnerIsNullOrDemoOwnerOrderByEventDate(owner(jwt));
    }

    private Event find(Long id,Jwt jwt,boolean write) {
        var event=(write?schedule.locked(id):schedule.findById(id))
            .filter(e -> e.demoOwner==null || e.demoOwner.equals(owner(jwt)))
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND,"Event not found"));
        if(write && owner(jwt)!=-1L && event.demoOwner==null)
            throw new ResponseStatusException(FORBIDDEN,"Demo admins can only change their own departures");
        return event;
    }

    @GetMapping("/events/{id}") Event detail(@PathVariable Long id,@AuthenticationPrincipal Jwt jwt) {
        return find(id,jwt,false);
    }

    @PostMapping("/events") @ResponseStatus(CREATED)
    Event create(@Valid @RequestBody EventInput input,@AuthenticationPrincipal Jwt jwt) {
        var e=new Event();
        e.apply(input);
        if(owner(jwt)!=-1L) e.demoOwner=owner(jwt);
        return schedule.save(e);
    }

    @PutMapping("/events/{id}") Event update(@PathVariable Long id,@Valid @RequestBody EventInput input,@AuthenticationPrincipal Jwt jwt) {
        var e=find(id,jwt,true);
        e.apply(input);
        return e;
    }

    @DeleteMapping("/events/{id}") @ResponseStatus(NO_CONTENT)
    void delete(@PathVariable Long id,@AuthenticationPrincipal Jwt jwt) {
        schedule.delete(find(id,jwt,true));
    }
}
