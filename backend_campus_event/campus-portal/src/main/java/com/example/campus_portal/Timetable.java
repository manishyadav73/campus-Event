package com.example.campus_portal;

import java.time.*;
import org.springframework.boot.*;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class Timetable implements ApplicationRunner {
    private final Schedule schedule;
    Timetable(Schedule schedule) {this.schedule=schedule;}

    @Override @Transactional
    public void run(ApplicationArguments args) {
        if(schedule.count()!=0) return;
        String[] rows={
            "Tech|Midnight Build Club|Innovation Lab|Turn a campus problem into a prototype. Bring a laptop and meet your team at the lab.|48|18",
            "Arts|Open Mic Express|Open Air Theatre|Five minutes on stage for poetry, stand-up or acoustic sets. Sign up for a slot at soundcheck.|120|17",
            "Sports|Sunrise 5K|Main Ground|Run the campus loop with the athletics club. Bib collection opens thirty minutes before the start.|100|6",
            "Career|Mock Interview Circuit|Placement Cell|Practise a technical round with alumni and take home written feedback.|36|10",
            "Community|Lake Cleanup Walk|North Gate|Join the eco club for a guided cleanup. Gloves and collection bags provided.|60|7",
            "Tech|Robot Line Trials|Robotics Lab|Tune your sensors and race an autonomous bot through a timed circuit.|32|14",
            "Arts|Frames of Avadi|Seminar Hall B|Bring a series of three street photographs for a student-led print critique.|40|16",
            "Sports|Futsal Floodlights|Sports Complex|Join a five-a-side squad for a round-robin evening tournament.|50|18",
            "Career|Resume Repair Cafe|Central Library|Bring a printed CV and a job description for an alumni review.|24|11",
            "Community|Book Swap Sunday|Library Courtyard|Swap a favourite paperback and leave a handwritten note for the next reader.|80|10",
            "Tech|Cloud Lab Live|Computing Centre|Deploy a small API and learn to read request logs with the developer club.|45|13",
            "Arts|Short Film Premiere|Main Auditorium|Watch six student shorts followed by a Q&A with their crews.|250|17"
        };
        var day=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        for(String row:rows) {
            var p=row.split("[|]");
            day=day.plusDays(2);
            if(p[1].endsWith("Sunday")) day=day.with(java.time.temporal.TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
            var e=new Event();
            e.seed=true;
            e.apply(new EventInput(p[1],p[3],p[2],day.atTime(Integer.parseInt(p[5]),30),"",p[0],Integer.valueOf(p[4])));
            schedule.save(e);
        }
    }
}
