import JSZip from 'jszip';

export async function buildSpringBootZipBuffer(): Promise<Buffer> {
  const zip = new JSZip();

  zip.file(
    'README.md',
    `# Nishi — Student Learning Platform (Java Spring Boot + HTML/CSS/JS)

Complete full-stack starter project matching the live **Nishi** workspace:
- **Backend**: Java 17+, Spring Boot 3.4, Spring Security (BCrypt + JWT), Spring Data JPA, H2 (default zero-setup) & PostgreSQL ready.
- **Frontend**: Responsive standalone HTML, CSS, and JavaScript dashboard (\`nishi-frontend/\`).
- **Gemini AI Tutor**: Server-side proxy reading \`GEMINI_API_KEY\` from environment variables with Simple English, Telugu, and Bilingual modes.
- **Programming Lab**: Isolated server-side code execution service with strict timeout and output limits (recommend running inside Docker or seccomp sandbox in production).

## Prerequisites
- Java 17 or 21 (\`java -version\`)
- Maven 3.9+ (\`mvn -version\`)
- A Gemini API key set as \`GEMINI_API_KEY\`

## Quick Start (Local with H2 Database)

1. Export your Gemini API key:
   - **macOS / Linux**: \`export GEMINI_API_KEY="your-key-here"\`
   - **Windows PowerShell**: \`$env:GEMINI_API_KEY="your-key-here"\`
2. Start the Spring Boot backend:
   \`\`\`bash
   cd nishi-backend
   mvn spring-boot:run
   \`\`\`
   API runs at \`http://localhost:8080/api\`.
   H2 Database Console: \`http://localhost:8080/h2-console\` (JDBC URL: \`jdbc:h2:mem:nishidb\`, user: \`sa\`, password empty).
3. Open the standalone frontend:
   \`\`\`bash
   cd nishi-frontend
   python3 -m http.server 5500
   \`\`\`
   Visit \`http://localhost:5500\`.

## Sample Student Accounts
- \`pulkamnisithareddy@gmail.com\` / \`12345\` (Nishitha Reddy — 25471A43AG, B.Tech CSE (AI), 2nd Year)
- \`ananya@nishi.edu\` / \`Nishi@2026\` (B.Tech CSE, Sem 4)
- \`rohan@nishi.edu\` / \`Nishi@2026\` (B.Tech ECE, Sem 4)
- \`meera@nishi.edu\` / \`Nishi@2026\` (B.Tech AI & DS, Sem 2)

## Switching to PostgreSQL / Docker
Run both backend and PostgreSQL with:
\`\`\`bash
GEMINI_API_KEY=your-key-here docker compose up --build
\`\`\`

## Environment Variables
- \`GEMINI_API_KEY\` — Required for \`POST /api/tutor/chat\`
- \`JWT_SECRET\` — Base64/32+ char signing secret (set a strong value in production)
- \`SPRING_DATASOURCE_URL\` — Override for PostgreSQL / MySQL
`
  );

  zip.file(
    'docker-compose.yml',
    `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: nishidb
      POSTGRES_USER: nishi
      POSTGRES_PASSWORD: nishi_dev_password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  backend:
    build: ./nishi-backend
    ports:
      - "8080:8080"
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/nishidb
      SPRING_DATASOURCE_USERNAME: nishi
      SPRING_DATASOURCE_PASSWORD: nishi_dev_password
      SPRING_JPA_HIBERNATE_DDL_AUTO: update
      GEMINI_API_KEY: \${GEMINI_API_KEY}
      JWT_SECRET: \${JWT_SECRET:-change-this-to-a-long-random-production-secret-32chars}
    depends_on:
      - db

volumes:
  pgdata:
`
  );

  // Backend files
  const b = 'nishi-backend';
  zip.file(
    `${b}/pom.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.4.0</version>
  </parent>
  <groupId>com.nishi</groupId>
  <artifactId>nishi-backend</artifactId>
  <version>1.0.0</version>
  <name>Nishi Student Learning Platform</name>
  <properties>
    <java.version>17</java.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-api</artifactId>
      <version>0.12.6</version>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-impl</artifactId>
      <version>0.12.6</version>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-jackson</artifactId>
      <version>0.12.6</version>
      <scope>runtime</scope>
    </dependency>
  </dependencies>
  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
`
  );

  zip.file(
    `${b}/Dockerfile`,
    `FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -q -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/nishi-backend-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
`
  );

  zip.file(
    `${b}/src/main/resources/application.properties`,
    `server.port=8080

# Default H2 Database (zero setup). Override via SPRING_DATASOURCE_URL for PostgreSQL.
spring.datasource.url=\${SPRING_DATASOURCE_URL:jdbc:h2:mem:nishidb;DB_CLOSE_DELAY=-1}
spring.datasource.username=\${SPRING_DATASOURCE_USERNAME:sa}
spring.datasource.password=\${SPRING_DATASOURCE_PASSWORD:}
spring.jpa.hibernate.ddl-auto=\${SPRING_JPA_HIBERNATE_DDL_AUTO:create-drop}
spring.jpa.defer-datasource-initialization=true
spring.h2.console.enabled=true
spring.sql.init.mode=always

# Server-side secrets
nishi.gemini.api-key=\${GEMINI_API_KEY:}
nishi.jwt.secret=\${JWT_SECRET:}
nishi.jwt.expiration-ms=86400000
`
  );

  zip.file(
    `${b}/src/main/resources/data.sql`,
    `-- Demo accounts seeded on startup by DataSeeder.java using BCryptPasswordEncoder.
-- Credentials: pulkamnisithareddy@gmail.com / 12345 | ananya@nishi.edu / Nishi@2026
`
  );

  const j = `${b}/src/main/java/com/nishi`;
  zip.file(
    `${j}/NishiApplication.java`,
    `package com.nishi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class NishiApplication {
  public static void main(String[] args) {
    SpringApplication.run(NishiApplication.class, args);
  }
}
`
  );

  zip.file(
    `${j}/entity/Student.java`,
    `package com.nishi.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "students")
public class Student {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(unique = true, nullable = false)
  private String rollNumber;

  @Column(nullable = false)
  private String fullName;

  @Column(unique = true, nullable = false)
  private String email;

  @JsonIgnore
  @Column(nullable = false)
  private String passwordHash;

  private String department;
  private int semester = 1;
  private String phone;
  private String preferredLanguage = "bilingual";
  private String bio;

  public Long getId() { return id; }
  public String getRollNumber() { return rollNumber; }
  public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
  public String getFullName() { return fullName; }
  public void setFullName(String fullName) { this.fullName = fullName; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getPasswordHash() { return passwordHash; }
  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
  public String getDepartment() { return department; }
  public void setDepartment(String department) { this.department = department; }
  public int getSemester() { return semester; }
  public void setSemester(int semester) { this.semester = semester; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public String getPreferredLanguage() { return preferredLanguage; }
  public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
  public String getBio() { return bio; }
  public void setBio(String bio) { this.bio = bio; }
}
`
  );

  zip.file(
    `${j}/entity/SubjectMark.java`,
    `package com.nishi.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "marks")
public class SubjectMark {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private Long studentId;
  private String subjectCode;
  private String subjectName;
  private int semester;
  private double internalScore;
  private double internalMax = 40;
  private double externalScore;
  private double externalMax = 60;
  private int credits = 3;

  public Long getId() { return id; }
  public Long getStudentId() { return studentId; }
  public void setStudentId(Long studentId) { this.studentId = studentId; }
  public String getSubjectCode() { return subjectCode; }
  public void setSubjectCode(String subjectCode) { this.subjectCode = subjectCode; }
  public String getSubjectName() { return subjectName; }
  public void setSubjectName(String subjectName) { this.subjectName = subjectName; }
  public int getSemester() { return semester; }
  public void setSemester(int semester) { this.semester = semester; }
  public double getInternalScore() { return internalScore; }
  public void setInternalScore(double internalScore) { this.internalScore = internalScore; }
  public double getInternalMax() { return internalMax; }
  public double getExternalScore() { return externalScore; }
  public void setExternalScore(double externalScore) { this.externalScore = externalScore; }
  public double getExternalMax() { return externalMax; }
  public int getCredits() { return credits; }
  public void setCredits(int credits) { this.credits = credits; }
}
`
  );

  zip.file(
    `${j}/entity/AttendanceRecord.java`,
    `package com.nishi.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "attendance")
public class AttendanceRecord {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  private Long studentId;
  private String subjectCode;
  private String subjectName;
  private int classesHeld;
  private int classesAttended;

  public Long getId() { return id; }
  public Long getStudentId() { return studentId; }
  public void setStudentId(Long studentId) { this.studentId = studentId; }
  public String getSubjectCode() { return subjectCode; }
  public void setSubjectCode(String subjectCode) { this.subjectCode = subjectCode; }
  public String getSubjectName() { return subjectName; }
  public void setSubjectName(String subjectName) { this.subjectName = subjectName; }
  public int getClassesHeld() { return classesHeld; }
  public void setClassesHeld(int classesHeld) { this.classesHeld = classesHeld; }
  public int getClassesAttended() { return classesAttended; }
  public void setClassesAttended(int classesAttended) { this.classesAttended = classesAttended; }
}
`
  );

  zip.file(
    `${j}/entity/ExamResult.java`,
    `package com.nishi.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "results")
public class ExamResult {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  private Long studentId;
  private int semester;
  private double sgpa;
  private int creditsEarned;
  private int backlogs;
  private String status;
  private String publishedDate;
  private String remarks;

  public Long getId() { return id; }
  public Long getStudentId() { return studentId; }
  public void setStudentId(Long studentId) { this.studentId = studentId; }
  public int getSemester() { return semester; }
  public void setSemester(int semester) { this.semester = semester; }
  public double getSgpa() { return sgpa; }
  public void setSgpa(double sgpa) { this.sgpa = sgpa; }
  public int getCreditsEarned() { return creditsEarned; }
  public void setCreditsEarned(int creditsEarned) { this.creditsEarned = creditsEarned; }
  public int getBacklogs() { return backlogs; }
  public void setBacklogs(int backlogs) { this.backlogs = backlogs; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getPublishedDate() { return publishedDate; }
  public void setPublishedDate(String publishedDate) { this.publishedDate = publishedDate; }
  public String getRemarks() { return remarks; }
  public void setRemarks(String remarks) { this.remarks = remarks; }
}
`
  );

  zip.file(
    `${j}/entity/Note.java`,
    `package com.nishi.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "notes")
public class Note {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  private Long studentId;
  private String title;
  private String subject;
  private String language = "bilingual";
  @Column(length = 4000)
  private String content;

  public Long getId() { return id; }
  public Long getStudentId() { return studentId; }
  public void setStudentId(Long studentId) { this.studentId = studentId; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getSubject() { return subject; }
  public void setSubject(String subject) { this.subject = subject; }
  public String getLanguage() { return language; }
  public void setLanguage(String language) { this.language = language; }
  public String getContent() { return content; }
  public void setContent(String content) { this.content = content; }
}
`
  );

  zip.file(
    `${j}/repository/StudentRepository.java`,
    `package com.nishi.repository;

import com.nishi.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
  Optional<Student> findByEmailIgnoreCase(String email);
  boolean existsByEmailIgnoreCase(String email);
}
`
  );

  zip.file(
    `${j}/repository/MarkRepository.java`,
    `package com.nishi.repository;

import com.nishi.entity.SubjectMark;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MarkRepository extends JpaRepository<SubjectMark, Long> {
  List<SubjectMark> findByStudentIdOrderBySemesterDescSubjectCodeAsc(Long studentId);
}
`
  );

  zip.file(
    `${j}/repository/AttendanceRepository.java`,
    `package com.nishi.repository;

import com.nishi.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {
  List<AttendanceRecord> findByStudentId(Long studentId);
}
`
  );

  zip.file(
    `${j}/repository/ResultRepository.java`,
    `package com.nishi.repository;

import com.nishi.entity.ExamResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ResultRepository extends JpaRepository<ExamResult, Long> {
  List<ExamResult> findByStudentIdOrderBySemesterAsc(Long studentId);
}
`
  );

  zip.file(
    `${j}/repository/NoteRepository.java`,
    `package com.nishi.repository;

import com.nishi.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NoteRepository extends JpaRepository<Note, Long> {
  List<Note> findByStudentIdOrderByIdDesc(Long studentId);
}
`
  );

  zip.file(
    `${j}/config/JwtService.java`,
    `package com.nishi.config;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Service
public class JwtService {
  private final SecretKey key;
  private final long expirationMs;

  public JwtService(
      @Value("\${nishi.jwt.secret:}") String configuredSecret,
      @Value("\${nishi.jwt.expiration-ms:86400000}") long expirationMs) {
    this.expirationMs = expirationMs;
    byte[] keyBytes;
    if (configuredSecret != null && configuredSecret.length() >= 32) {
      keyBytes = configuredSecret.getBytes(StandardCharsets.UTF_8);
    } else {
      keyBytes = new byte[32];
      new SecureRandom().nextBytes(keyBytes);
    }
    this.key = Keys.hmacShaKeyFor(keyBytes);
  }

  public String createToken(Long studentId, String email) {
    Date now = new Date();
    return Jwts.builder()
        .subject(String.valueOf(studentId))
        .claim("email", email)
        .issuedAt(now)
        .expiration(new Date(now.getTime() + expirationMs))
        .signWith(key)
        .compact();
  }

  public Long extractStudentId(String token) {
    String sub = Jwts.parser()
        .verifyWith(key)
        .build()
        .parseSignedClaims(token)
        .getPayload()
        .getSubject();
    return Long.parseLong(sub);
  }
}
`
  );

  zip.file(
    `${j}/config/JwtAuthFilter.java`,
    `package com.nishi.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {
  private final JwtService jwtService;

  public JwtAuthFilter(JwtService jwtService) {
    this.jwtService = jwtService;
  }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    String header = req.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
      try {
        Long studentId = jwtService.extractStudentId(header.substring(7));
        UsernamePasswordAuthenticationToken auth =
            new UsernamePasswordAuthenticationToken(studentId, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(auth);
      } catch (Exception ignored) {
        SecurityContextHolder.clearContext();
      }
    }
    chain.doFilter(req, res);
  }
}
`
  );

  zip.file(
    `${j}/config/SecurityConfig.java`,
    `package com.nishi.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;

import java.util.List;

@Configuration
public class SecurityConfig {
  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
    return http
        .csrf(csrf -> csrf.disable())
        .cors(cors -> cors.configurationSource(req -> {
          CorsConfiguration cfg = new CorsConfiguration();
          cfg.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
          cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
          cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));
          return cfg;
        }))
        .headers(h -> h.frameOptions(f -> f.sameOrigin()))
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/auth/**", "/h2-console/**").permitAll()
            .anyRequest().authenticated())
        .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
        .build();
  }
}
`
  );

  zip.file(
    `${j}/config/DataSeeder.java`,
    `package com.nishi.config;

import com.nishi.entity.*;
import com.nishi.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {
  private final StudentRepository students;
  private final MarkRepository marks;
  private final AttendanceRepository attendance;
  private final ResultRepository results;
  private final NoteRepository notes;
  private final PasswordEncoder encoder;

  public DataSeeder(StudentRepository students, MarkRepository marks, AttendanceRepository attendance,
                    ResultRepository results, NoteRepository notes, PasswordEncoder encoder) {
    this.students = students;
    this.marks = marks;
    this.attendance = attendance;
    this.results = results;
    this.notes = notes;
    this.encoder = encoder;
  }

  @Override
  public void run(String... args) {
    if (students.count() > 0) return;

    Student ananya = new Student();
    ananya.setRollNumber("25471A43AG");
    ananya.setFullName("Nishitha Reddy");
    ananya.setEmail("pulkamnisithareddy@gmail.com");
    ananya.setPasswordHash(encoder.encode("12345"));
    ananya.setDepartment("B.Tech CSE (AI)");
    ananya.setSemester(3);
    ananya.setPhone("8125834160");
    ananya.setPreferredLanguage("bilingual");
    ananya.setBio("2nd Year B.Tech CSE (AI), Section B · Father: Penchalareddy (9542530724) · Building Nishi with Spring Boot, AI foundations, and bilingual notes.");
    ananya = students.save(ananya);

    SubjectMark m1 = new SubjectMark();
    m1.setStudentId(ananya.getId());
    m1.setSubjectCode("CS401");
    m1.setSubjectName("Design & Analysis of Algorithms");
    m1.setSemester(4);
    m1.setInternalScore(37);
    m1.setExternalScore(54);
    m1.setCredits(4);
    marks.save(m1);

    SubjectMark m2 = new SubjectMark();
    m2.setStudentId(ananya.getId());
    m2.setSubjectCode("CS402");
    m2.setSubjectName("Database Management Systems");
    m2.setSemester(4);
    m2.setInternalScore(35);
    m2.setExternalScore(52);
    m2.setCredits(4);
    marks.save(m2);

    AttendanceRecord a1 = new AttendanceRecord();
    a1.setStudentId(ananya.getId());
    a1.setSubjectCode("CS401");
    a1.setSubjectName("Design & Analysis of Algorithms");
    a1.setClassesHeld(42);
    a1.setClassesAttended(39);
    attendance.save(a1);

    AttendanceRecord a2 = new AttendanceRecord();
    a2.setStudentId(ananya.getId());
    a2.setSubjectCode("CS405");
    a2.setSubjectName("Computer Networks");
    a2.setClassesHeld(35);
    a2.setClassesAttended(25);
    attendance.save(a2);

    ExamResult r1 = new ExamResult();
    r1.setStudentId(ananya.getId());
    r1.setSemester(3);
    r1.setSgpa(8.91);
    r1.setCreditsEarned(22);
    r1.setBacklogs(0);
    r1.setStatus("Distinction");
    r1.setPublishedDate("2026-05-14");
    r1.setRemarks("Department Honor Roll");
    results.save(r1);

    Note n1 = new Note();
    n1.setStudentId(ananya.getId());
    n1.setTitle("Binary Search Summary");
    n1.setSubject("Algorithms");
    n1.setLanguage("bilingual");
    n1.setContent("English: Halves the sorted search space each step — O(log n).\\nతెలుగు: ప్రతి దశలో సగం భాగాన్ని వదిలేస్తుంది.");
    notes.save(n1);
  }
}
`
  );

  zip.file(
    `${j}/service/GeminiTutorService.java`,
    `package com.nishi.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class GeminiTutorService {
  private final String apiKey;
  private final RestTemplate restTemplate = new RestTemplate();
  private final ObjectMapper mapper = new ObjectMapper();

  public GeminiTutorService(@Value("\${nishi.gemini.api-key:}") String apiKey) {
    this.apiKey = apiKey;
  }

  public String explain(String question, String language, String studentName) throws Exception {
    if (apiKey == null || apiKey.isBlank()) {
      throw new IllegalStateException("GEMINI_API_KEY is not configured in environment variables.");
    }
    String mode = switch (language == null ? "bilingual" : language) {
      case "te" -> "Explain simply in Telugu script (తెలుగు), keeping key technical terms in parentheses.";
      case "en" -> "Explain in simple, clear English with a short example.";
      default -> "Provide TWO sections: English explanation with an example, then Telugu (తెలుగు) explanation.";
    };
    String prompt = "You are Nishi, a helpful tutor for " + studentName + ". " + mode + "\\n\\nQuestion: " + question;
    String url = "https://generativelanguage.googleapis.com/v1beta/interactions";

    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_JSON);
    headers.set("x-goog-api-key", apiKey);

    Map<String, Object> body = Map.of(
        "model", "gemini-helium",
        "input", prompt,
        "store", false
    );

    ResponseEntity<String> response = restTemplate.postForEntity(
        url, new HttpEntity<>(body, headers), String.class);
    JsonNode root = mapper.readTree(response.getBody());
    return root.path("output_text").asText("No explanation returned.");
  }
}
`
  );

  zip.file(
    `${j}/service/CodeSandboxService.java`,
    `package com.nishi.service;

import org.springframework.stereotype.Service;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class CodeSandboxService {
  // Executes Python code in isolated mode (-I -S -B) with a hard 2.5s timeout.
  // For multi-tenant production, wrap execution inside an unprivileged container (e.g. Docker/gVisor).
  public Map<String, Object> runPython(String code) throws Exception {
    ProcessBuilder pb = new ProcessBuilder("python3", "-I", "-S", "-B", "-c", code);
    pb.environment().clear();
    pb.redirectErrorStream(false);
    Process p = pb.start();
    boolean finished = p.waitFor(2500, TimeUnit.MILLISECONDS);
    if (!finished) {
      p.destroyForcibly();
      return Map.of("stdout", "", "stderr", "Timed out after 2.5s", "exitCode", 124);
    }
    String out = new String(p.getInputStream().readNBytes(16384), StandardCharsets.UTF_8);
    String err = new String(p.getErrorStream().readNBytes(16384), StandardCharsets.UTF_8);
    return Map.of("stdout", out, "stderr", err, "exitCode", p.exitValue());
  }
}
`
  );

  zip.file(
    `${j}/controller/AuthController.java`,
    `package com.nishi.controller;

import com.nishi.config.JwtService;
import com.nishi.entity.Student;
import com.nishi.repository.StudentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  private final StudentRepository students;
  private final PasswordEncoder encoder;
  private final JwtService jwt;

  public AuthController(StudentRepository students, PasswordEncoder encoder, JwtService jwt) {
    this.students = students;
    this.encoder = encoder;
    this.jwt = jwt;
  }

  public record LoginReq(@Email @NotBlank String email, @NotBlank String password) {}
  public record RegisterReq(
      @NotBlank String fullName,
      @Email @NotBlank String email,
      @Size(min = 6) String password,
      @NotBlank String rollNumber,
      String department,
      int semester) {}

  @PostMapping("/login")
  public ResponseEntity<?> login(@Valid @RequestBody LoginReq req) {
    return students.findByEmailIgnoreCase(req.email())
        .filter(s -> encoder.matches(req.password(), s.getPasswordHash()))
        .map(s -> ResponseEntity.ok(Map.of("token", jwt.createToken(s.getId(), s.getEmail()), "student", s)))
        .orElseGet(() -> ResponseEntity.status(401).body(Map.of("error", "Invalid email or password")));
  }

  @PostMapping("/register")
  public ResponseEntity<?> register(@Valid @RequestBody RegisterReq req) {
    if (students.existsByEmailIgnoreCase(req.email())) {
      return ResponseEntity.status(409).body(Map.of("error", "Email already registered"));
    }
    Student s = new Student();
    s.setFullName(req.fullName());
    s.setEmail(req.email().toLowerCase());
    s.setPasswordHash(encoder.encode(req.password()));
    s.setRollNumber(req.rollNumber());
    s.setDepartment(req.department() == null ? "Computer Science" : req.department());
    s.setSemester(Math.max(1, req.semester()));
    s = students.save(s);
    return ResponseEntity.status(201).body(Map.of("token", jwt.createToken(s.getId(), s.getEmail()), "student", s));
  }
}
`
  );

  zip.file(
    `${j}/controller/AcademicController.java`,
    `package com.nishi.controller;

import com.nishi.entity.*;
import com.nishi.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AcademicController {
  private final StudentRepository students;
  private final MarkRepository marks;
  private final AttendanceRepository attendance;
  private final ResultRepository results;
  private final NoteRepository notes;

  public AcademicController(StudentRepository students, MarkRepository marks,
                            AttendanceRepository attendance, ResultRepository results, NoteRepository notes) {
    this.students = students;
    this.marks = marks;
    this.attendance = attendance;
    this.results = results;
    this.notes = notes;
  }

  private Long uid(Authentication auth) {
    return (Long) auth.getPrincipal();
  }

  @GetMapping("/dashboard")
  public Map<String, Object> dashboard(Authentication auth) {
    Long id = uid(auth);
    return Map.of(
        "student", students.findById(id).orElseThrow(),
        "marks", marks.findByStudentIdOrderBySemesterDescSubjectCodeAsc(id),
        "attendance", attendance.findByStudentId(id),
        "results", results.findByStudentIdOrderBySemesterAsc(id),
        "notes", notes.findByStudentIdOrderByIdDesc(id)
    );
  }

  @PostMapping("/marks")
  public SubjectMark addMark(@RequestBody SubjectMark mark, Authentication auth) {
    mark.setStudentId(uid(auth));
    return marks.save(mark);
  }

  @PostMapping("/notes")
  public Note addNote(@RequestBody Note note, Authentication auth) {
    note.setStudentId(uid(auth));
    return notes.save(note);
  }
}
`
  );

  zip.file(
    `${j}/controller/TutorAndLabController.java`,
    `package com.nishi.controller;

import com.nishi.entity.Student;
import com.nishi.repository.StudentRepository;
import com.nishi.service.CodeSandboxService;
import com.nishi.service.GeminiTutorService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class TutorAndLabController {
  private final GeminiTutorService tutor;
  private final CodeSandboxService sandbox;
  private final StudentRepository students;

  public TutorAndLabController(GeminiTutorService tutor, CodeSandboxService sandbox, StudentRepository students) {
    this.tutor = tutor;
    this.sandbox = sandbox;
    this.students = students;
  }

  @PostMapping("/tutor/chat")
  public ResponseEntity<?> chat(@RequestBody Map<String, String> body, Authentication auth) {
    try {
      Student s = students.findById((Long) auth.getPrincipal()).orElseThrow();
      String reply = tutor.explain(body.get("message"), body.get("language"), s.getFullName());
      return ResponseEntity.ok(Map.of("reply", reply));
    } catch (Exception e) {
      return ResponseEntity.status(502).body(Map.of("error", e.getMessage()));
    }
  }

  @PostMapping("/lab/run")
  public ResponseEntity<?> run(@RequestBody Map<String, String> body) {
    try {
      return ResponseEntity.ok(sandbox.runPython(body.getOrDefault("code", "")));
    } catch (Exception e) {
      return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
    }
  }
}
`
  );

  // Standalone HTML/CSS/JS Frontend
  const f = 'nishi-frontend';
  zip.file(
    `${f}/index.html`,
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nishi — Student Learning Platform</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="authView" class="auth-shell">
    <form id="loginForm" class="card auth-card">
      <h1>Nishi</h1>
      <p class="muted">Student Learning Platform (Spring Boot Edition)</p>
      <label>Email <input type="email" id="email" value="pulkamnisithareddy@gmail.com" required /></label>
      <label>Password <input type="password" id="password" value="12345" required /></label>
      <button type="submit" class="btn-primary">Sign In</button>
      <p id="authError" class="error"></p>
    </form>
  </div>

  <div id="appView" class="app-shell hidden">
    <aside class="sidebar">
      <div class="brand">Nishi</div>
      <nav>
        <button data-tab="profile" class="nav-btn pink active">Student Profile</button>
        <button data-tab="marks" class="nav-btn blue">Marks</button>
        <button data-tab="attendance" class="nav-btn yellow">Attendance</button>
        <button data-tab="results" class="nav-btn red">Results</button>
        <button data-tab="tutor" class="nav-btn violet">Gemini AI Tutor</button>
        <button data-tab="lab" class="nav-btn orange">Programming Lab</button>
      </nav>
      <button id="logoutBtn" class="btn-ghost">Sign Out</button>
    </aside>
    <main id="content" class="content"></main>
  </div>
  <script src="app.js"></script>
</body>
</html>
`
  );

  zip.file(
    `${f}/styles.css`,
    `:root {
  --bg: #f7f8fa; --surface: #fff; --border: #e4e7ec; --ink: #0f172a; --muted: #475569;
  --pink: #db2777; --blue: #2563eb; --yellow: #b45309; --red: #dc2626; --violet: #7c3aed; --orange: #ea580c;
}
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--ink); }
.hidden { display: none !important; }
.auth-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 24px; }
.auth-card { width: 100%; max-width: 380px; display: flex; flex-direction: column; gap: 14px; }
label { display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 500; }
input, textarea, select { border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; font: inherit; }
.btn-primary { background: var(--ink); color: #fff; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 600; cursor: pointer; }
.btn-ghost { background: transparent; border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; cursor: pointer; }
.error { color: var(--red); font-size: 13px; margin: 0; }
.muted { color: var(--muted); font-size: 14px; margin: 0; }
.app-shell { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
.sidebar { background: var(--surface); border-right: 1px solid var(--border); padding: 20px; display: flex; flex-direction: column; gap: 16px; }
.brand { font-size: 22px; font-weight: 700; }
nav { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.nav-btn { text-align: left; border: 0; background: transparent; padding: 10px 12px; border-radius: 8px; font-weight: 500; cursor: pointer; color: var(--muted); }
.nav-btn.active.pink { background: #fdf2f8; color: var(--pink); }
.nav-btn.active.blue { background: #eff6ff; color: var(--blue); }
.nav-btn.active.yellow { background: #fef9c3; color: var(--yellow); }
.nav-btn.active.red { background: #fef2f2; color: var(--red); }
.nav-btn.active.violet { background: #f5f3ff; color: var(--violet); }
.nav-btn.active.orange { background: #fff7ed; color: var(--orange); }
.content { padding: 32px; max-width: 960px; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; }
th, td { text-align: left; padding: 10px; border-bottom: 1px solid var(--border); font-size: 14px; }
pre { background: #0f172a; color: #f8fafc; padding: 16px; border-radius: 10px; overflow: auto; }
@media (max-width: 768px) { .app-shell { grid-template-columns: 1fr; } }
`
  );

  zip.file(
    `${f}/app.js`,
    `const API = "http://localhost:8080/api";
let token = null;
let state = null;
let currentTab = "profile";

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const res = await fetch(API + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) {
    document.getElementById("authError").textContent = data.error || "Sign in failed";
    return;
  }
  token = data.token;
  document.getElementById("authView").classList.add("hidden");
  document.getElementById("appView").classList.remove("hidden");
  await loadDashboard();
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  token = null; state = null;
  document.getElementById("appView").classList.add("hidden");
  document.getElementById("authView").classList.remove("hidden");
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    render();
  });
});

async function loadDashboard() {
  const res = await fetch(API + "/dashboard", { headers: { Authorization: "Bearer " + token } });
  state = await res.json();
  render();
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() {
  const root = document.getElementById("content");
  if (!state) return;
  if (currentTab === "profile") {
    const s = state.student;
    root.innerHTML = \`<div class="card"><h2>\${escapeHtml(s.fullName)}</h2><p class="muted">\${escapeHtml(s.rollNumber)} · \${escapeHtml(s.department)} · Semester \${s.semester}</p><p>\${escapeHtml(s.bio)}</p></div>\`;
  } else if (currentTab === "marks") {
    const rows = state.marks.map((m) => \`<tr><td>\${escapeHtml(m.subjectCode)}</td><td>\${escapeHtml(m.subjectName)}</td><td>\${m.internalScore}/\${m.internalMax}</td><td>\${m.externalScore}/\${m.externalMax}</td></tr>\`).join("");
    root.innerHTML = \`<div class="card"><h2>Marks</h2><table><thead><tr><th>Code</th><th>Subject</th><th>Internal</th><th>External</th></tr></thead><tbody>\${rows}</tbody></table></div>\`;
  } else if (currentTab === "attendance") {
    const rows = state.attendance.map((a) => \`<tr><td>\${escapeHtml(a.subjectCode)}</td><td>\${escapeHtml(a.subjectName)}</td><td>\${a.classesAttended}/\${a.classesHeld}</td><td>\${Math.round((a.classesAttended / Math.max(1, a.classesHeld)) * 100)}%</td></tr>\`).join("");
    root.innerHTML = \`<div class="card"><h2>Attendance</h2><table><thead><tr><th>Code</th><th>Subject</th><th>Classes</th><th>%</th></tr></thead><tbody>\${rows}</tbody></table></div>\`;
  } else if (currentTab === "results") {
    const rows = state.results.map((r) => \`<tr><td>Sem \${r.semester}</td><td>\${r.sgpa}</td><td>\${r.creditsEarned}</td><td>\${escapeHtml(r.status)}</td></tr>\`).join("");
    root.innerHTML = \`<div class="card"><h2>Results</h2><table><thead><tr><th>Semester</th><th>SGPA</th><th>Credits</th><th>Status</th></tr></thead><tbody>\${rows}</tbody></table></div>\`;
  } else if (currentTab === "tutor") {
    root.innerHTML = \`<div class="card"><h2>Gemini AI Tutor (English & Telugu)</h2><select id="lang"><option value="bilingual">English + Telugu</option><option value="en">Simple English</option><option value="te">Telugu (తెలుగు)</option></select><textarea id="prompt" rows="4" placeholder="Ask any study topic..." style="width:100%;margin:12px 0"></textarea><button id="askBtn" class="btn-primary">Ask Tutor</button><pre id="tutorOut" style="white-space:pre-wrap;margin-top:12px"></pre></div>\`;
    document.getElementById("askBtn").onclick = async () => {
      const res = await fetch(API + "/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ message: document.getElementById("prompt").value, language: document.getElementById("lang").value })
      });
      const data = await res.json();
      document.getElementById("tutorOut").textContent = data.reply || data.error;
    };
  } else if (currentTab === "lab") {
    root.innerHTML = \`<div class="card"><h2>Programming Lab (Python)</h2><textarea id="code" rows="8" style="width:100%;font-family:monospace">print("Hello from Nishi Spring Boot Lab!")\\nprint(sum(range(1, 11)))</textarea><button id="runBtn" class="btn-primary" style="margin-top:10px">Run Code</button><pre id="labOut" style="margin-top:12px"></pre></div>\`;
    document.getElementById("runBtn").onclick = async () => {
      const res = await fetch(API + "/lab/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ code: document.getElementById("code").value })
      });
      const data = await res.json();
      document.getElementById("labOut").textContent = (data.stdout || "") + (data.stderr ? "\\n" + data.stderr : "");
    };
  }
}
`
  );

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
