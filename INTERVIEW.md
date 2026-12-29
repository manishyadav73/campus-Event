# Campus Departures · Interview guide

## Architecture aur request flow

React + Vite browser mein timetable dikhate hain. Tailwind aur custom CSS se tickets bante hain. GSAP scroll aur stub handle karta hai, Framer Motion board ke letters. Spring Boot API permissions aur business rules enforce karti hai. JPA PostgreSQL mein records store karta hai.

Example: Student Register dabata hai → React bearer token ke saath POST /events/1/register bhejta hai → Spring Security token aur STUDENT scope check karti hai → Events.register transaction ke andar event lock karta hai → duplicate, date aur seats check hoti hain → booking insert aur counter increment ek saath commit hote hain → 201 par UI stamp dikhata hai. 409 par error aata hai. Network failure mein My Passes refresh karke result check karo.

## JWT flow

Signup mein role server STUDENT set karta hai. BCrypt password hash banata hai. Login par matches se password verify hota hai. Server HS256 se one-hour JWT sign karta hai. Subject mein account ID, scope mein role aur demo claim mein restricted mode hai. React sessionStorage se token lekar Authorization header bhejta hai. Spring signature aur expiry check karke scope ko authority banati hai. Logout browser session clear karta hai. Token expiry se pehle server-side revoke nahi hota.

## Database design

Account(id, unique email, hash, role, demo) aur Event(id, title, location, description, imageUrl, eventDate, category, capacity, booked, seed, demoOwner) ke beech many-to-many relation hai. Booking(code UUID, event_id FK, student_id FK) join entity hai. Pair unique hai. Event delete karne par uski bookings bhi same transaction mein delete hoti hain.

### Last seat dry run

Capacity 50, booked 49. A aur B same event maangte hain. A ko PESSIMISTIC_WRITE row lock pehle mila. B wait karta hai. A booking banata hai aur booked 50 karke commit karta hai. PostgreSQL ke READ COMMITTED par B ko updated row milti hai. B ko 409 milta hai. Agar A rollback kare to B seat le sakta hai. Alag event ka lock independent hai. Unique constraint ek hi student ki duplicate entry rokta hai. Akela unique constraint do alag students ko last seat lene se nahi rokta.

## 25 likely questions

1. **React kyun?** Board, ticket aur form reusable components hain. State change par relevant view update hota hai.
2. **Vite ka role?** Dev server aur optimized static build deta hai. Browser mein Java code nahi chalta.
3. **Spring Boot kyun?** Security filter chain, dependency injection, validation aur transaction support ek ecosystem mein milte hain.
4. **Controller aur repository mein kya difference hai?** Controller HTTP input aur response handle karta hai. Repository database access karti hai. Abhi use cases chhote hain, isliye transaction controller method par hai. Complex rules badhne par service layer extract karunga.
5. **DTO ki zaroorat?** EventInput mein allowed fields hi hain. Client booked ya seed set nahi kar sakta.
6. **401 vs 403?** Invalid ya missing login par 401. Valid student token se admin action par 403.
7. **201, 204 aur 409 kab?** Create par 201, successful delete par 204, duplicate ya full event par 409.
8. **BCrypt kyun?** Salt aur adjustable work factor ke saath password hash karta hai. Login par original password recover nahi karte.
9. **JWT encrypted hai?** Nahi. Payload readable hai. Signature tampering detect karti hai. Secrets payload mein nahi daalte.
10. **Student khud admin ban sakta hai?** Signup role ignore karta hai. Real admin startup config se banta hai. Public demo admin sirf apne private events modify kar sakta hai.
11. **CORS kya karta hai?** Browser ko batata hai kis origin ko response read karne dena hai. API authorization alag security check hai.
12. **CSRF disabled kyun?** Browser cookie automatically login nahi karati. App explicitly bearer header bhejti hai. Cookie auth use karun to CSRF design revisit karunga.
13. **XSS kaise reduce kiya?** React text escape karta hai. Raw HTML injection hata diya. Still XSS se browser token risk hai.
14. **PostgreSQL kyun?** Foreign keys, unique constraints aur transactional row locking booking use case ke liye useful hain.
15. **LocalDateTime ki limitation?** Offset store nahi hota. Yahan saare events Asia/Kolkata mein hain. Multi-country app mein Instant aur venue zone store karunga.
16. **Duplicate kaise rukta hai?** Friendly error ke liye exists check aur database par unique pair final guard hai.
17. **synchronized kyun nahi?** Multiple JVM mein alag locks honge. Database lock sab instances share karte hain.
18. **Optimistic locking alternative?** Version field se stale write fail hota hai. Retry par availability fir check karni padti hai.
19. **Counter drift kab hoga?** Agar koi manual SQL se sirf booking badle. App dono same transaction mein update karti hai. Reconciliation ke liye COUNT compare karunga.
20. **Capacity kam kar sakte hain?** Existing bookings se neeche nahi. Edit aur booking same event lock lete hain.
21. **QR mein kya hai?** Opaque booking UUID. Email ya JWT nahi hai. Screenshot copy ho sakta hai. Single-use check-in future scope hai.
22. **CSV mein privacy?** Demo admin ko masked identities aur hidden pass codes milte hain. Real admin export mein formula prefixes neutralize hote hain.
23. **Render cold start?** Public timetable browser cache se dikhta hai. Live response aane tak booking disable hoti hai. First visit par cache nahi hota.
24. **Concurrency ka test?** ApiTest mein ek seat ke liye chaar independent HTTP requests bhejte hain. Expected ek 201 aur teen 409. Test DB H2 hai, Local PostgreSQL par bhi same race mein ek 201 aur teen 409 mile.
25. **Production mein next improvement?** Rate limits, demo cleanup, versioned migrations, pagination, email verification aur audited check-in add karunga. Seed data simulated hai.

## Two-minute demo

- **0:00–0:20** “Campus Departures mein students campus events ko railway departures ki tarah browse karte hain.” Board par countdown dikhao, category select karo aur ticket kholo.
- **0:20–0:45** “Try as Student ek temporary identity banata hai.” Register dabao, BOARDED stamp aur My Passes ka QR dikhao.
- **0:45–1:05** “Page refresh ke baad bhi pass database se aata hai.” Wapas jaake booked event aur available seats dikhao. Last seat ka A/B example bolo.
- **1:05–1:35** Logout → Try as Admin. Registrations, masked attendee list aur CSV export dikhao. Apna demo event banao aur edit karo.
- **1:35–1:50** “Demo admin shared timetable change nahi kar sakta.” Apna demo event delete karo.
- **1:50–2:00** “Main trade-off ek event par serialized writes hain. Correctness ke liye ye choose kiya. Next step single-use QR check-in hai.”
