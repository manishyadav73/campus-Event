package com.example.campus_portal;

import jakarta.persistence.*;
import java.util.*;
import org.springframework.data.jpa.repository.*;

@Entity
@Table(uniqueConstraints=@UniqueConstraint(columnNames={"event_id","student_id"}))
class Booking {
    @Id @GeneratedValue(strategy=GenerationType.UUID) UUID code;
    @ManyToOne(optional=false) @JoinColumn(name="event_id") Event event;
    @ManyToOne(optional=false) @JoinColumn(name="student_id") Account student;
    protected Booking() {}
    Booking(Event event,Account student) {
        this.event=event;
        this.student=student;
    }
}

interface Bookings extends JpaRepository<Booking,UUID> {
    boolean existsByEventIdAndStudentId(Long event,Long student);
    List<Booking> findByStudentIdOrderByEventEventDate(Long id);
    List<Booking> findByEventId(Long id);
    void deleteByEventId(Long id);
}
