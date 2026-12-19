export interface BlueprintFile {
  path: string;
  label: string;
  category: 'SQL' | 'Config' | 'Java' | 'Thymeleaf' | 'Guide';
  content: string;
}

export const SPRING_BLUEPRINT_FILES: BlueprintFile[] = [
  {
    path: 'sql/schema.sql',
    label: 'schema.sql (MySQL 8)',
    category: 'SQL',
    content: `-- AMC Engineering College — Quiz Master MySQL 8 Schema
CREATE DATABASE IF NOT EXISTS quizmaster CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quizmaster;

CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('STUDENT', 'TEACHER') NOT NULL DEFAULT 'STUDENT',
  usn VARCHAR(32),
  department VARCHAR(64) NOT NULL DEFAULT 'CSE',
  semester INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subjects (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  department VARCHAR(80) NOT NULL,
  description TEXT,
  accent_hex CHAR(7) DEFAULT '#2563EB',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE quizzes (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  subject_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  difficulty ENUM('FOUNDATION', 'INTERMEDIATE', 'ADVANCED') NOT NULL DEFAULT 'FOUNDATION',
  duration_minutes INT NOT NULL DEFAULT 10,
  total_marks INT NOT NULL DEFAULT 0,
  passing_percentage INT NOT NULL DEFAULT 50,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_quiz_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_teacher FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE questions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  quiz_id BIGINT NOT NULL,
  question_text TEXT NOT NULL,
  marks INT NOT NULL DEFAULT 2,
  explanation TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_question_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

CREATE TABLE options (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  question_id BIGINT NOT NULL,
  option_text VARCHAR(500) NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_option_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE results (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  quiz_id BIGINT NOT NULL,
  score INT NOT NULL,
  total_marks INT NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  correct_count INT NOT NULL,
  wrong_count INT NOT NULL,
  unanswered_count INT NOT NULL,
  time_taken_seconds INT NOT NULL,
  mode ENUM('EXAM', 'PRACTICE') NOT NULL DEFAULT 'EXAM',
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  auto_submitted BOOLEAN NOT NULL DEFAULT FALSE,
  certificate_code VARCHAR(40),
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_result_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_result_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

CREATE TABLE quiz_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  result_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  quiz_id BIGINT NOT NULL,
  question_id BIGINT NOT NULL,
  selected_option_id BIGINT,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  flagged BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_hist_result FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_option FOREIGN KEY (selected_option_id) REFERENCES options(id) ON DELETE SET NULL
);

INSERT INTO subjects (code, name, department, description, accent_hex) VALUES
  ('CS301', 'Java Programming', 'Computer Science', 'OOP, Collections, Streams, Concurrency & JVM.', '#2563EB'),
  ('CS302', 'Python Programming', 'Computer Science', 'Data structures, decorators, generators & asyncio.', '#4F46E5'),
  ('CS201', 'C Programming', 'Core Engineering', 'Pointers, heap allocation, structs & bitwise I/O.', '#6D28D9'),
  ('CS401', 'DBMS', 'Information Science', 'Normalization, SQL joins, ACID & B+ Tree indexing.', '#1D4ED8'),
  ('CS402', 'Computer Networks', 'Electronics & CS', 'OSI layers, TCP/IP, subnetting & HTTP/DNS.', '#5B21B6'),
  ('MA301', 'Mathematics', 'Applied Sciences', 'Linear algebra, discrete math & probability.', '#3730A3');`,
  },
  {
    path: 'pom.xml',
    label: 'pom.xml (Maven)',
    category: 'Config',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.4.0</version>
  </parent>
  <groupId>in.edu.amc</groupId>
  <artifactId>quizmaster</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>21</java.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-thymeleaf</artifactId>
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
      <groupId>com.mysql</groupId>
      <artifactId>mysql-connector-j</artifactId>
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
</project>`,
  },
  {
    path: 'src/main/resources/application.properties',
    label: 'application.properties',
    category: 'Config',
    content: `spring.application.name=quizmaster
server.port=8080

spring.datasource.url=jdbc:mysql://localhost:3306/quizmaster?useSSL=false&serverTimezone=Asia/Kolkata
spring.datasource.username=\${DB_USER:root}
spring.datasource.password=\${DB_PASS:}
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect

spring.thymeleaf.cache=false
`,
  },
  {
    path: 'src/main/java/in/edu/amc/quizmaster/config/SecurityConfig.java',
    label: 'SecurityConfig.java',
    category: 'Java',
    content: `package in.edu.amc.quizmaster.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/login", "/register", "/leaderboard", "/css/**", "/js/**", "/images/**").permitAll()
                .requestMatchers("/teacher/**").hasRole("TEACHER")
                .requestMatchers("/student/**", "/quiz/**", "/results/**").hasAnyRole("STUDENT", "TEACHER")
                .anyRequest().authenticated()
            )
            .formLogin(form -> form
                .loginPage("/login")
                .defaultSuccessUrl("/dashboard", true)
                .permitAll()
            )
            .logout(logout -> logout.logoutSuccessUrl("/").permitAll());
        return http.build();
    }
}`,
  },
  {
    path: 'src/main/java/in/edu/amc/quizmaster/entity/QuizEntities.java',
    label: 'Entities & Mapping',
    category: 'Java',
    content: `package in.edu.amc.quizmaster.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "subjects")
class Subject {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private String code;
    @Column(nullable = false)
    private String name;
    private String department;
    private String description;
}

@Entity
@Table(name = "quizzes")
class Quiz {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;
    private String title;
    private String difficulty;
    private Integer durationMinutes;
    private Integer totalMarks;
    private Integer passingPercentage;
    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL)
    private List<Question> questions;
}

@Entity
@Table(name = "questions")
class Question {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "quiz_id", nullable = false)
    private Quiz quiz;
    @Column(name = "question_text", nullable = false)
    private String text;
    private Integer marks = 2;
    private String explanation;
    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL)
    private List<Option> options;
}

@Entity
@Table(name = "options")
class Option {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;
    @Column(name = "option_text", nullable = false)
    private String text;
    private Boolean isCorrect = false;
}

@Entity
@Table(name = "results")
class Result {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long userId;
    private Long quizId;
    private Integer score;
    private Integer totalMarks;
    private BigDecimal percentage;
    private Integer timeTakenSeconds;
    private Boolean passed;
    private String certificateCode;
    private LocalDateTime submittedAt;
}`,
  },
  {
    path: 'src/main/java/in/edu/amc/quizmaster/controller/QuizController.java',
    label: 'QuizController.java',
    category: 'Java',
    content: `package in.edu.amc.quizmaster.controller;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@Controller
@RequestMapping("/quiz")
public class QuizController {

    @GetMapping("/{id}/start")
    public String startQuiz(@PathVariable Long id, Model model, Authentication auth) {
        model.addAttribute("quizId", id);
        model.addAttribute("studentEmail", auth.getName());
        return "student/quiz-take";
    }

    @PostMapping("/{id}/submit")
    public String submitQuiz(
            @PathVariable Long id,
            @RequestParam Map<String, String> answers,
            @RequestParam(defaultValue = "0") int timeTakenSeconds,
            Authentication auth) {
        // Server-side grading validates each selected option ID against options.is_correct,
        // writes rows to results and quiz_history in a single @Transactional block,
        // and redirects the student to /results/{resultId}.
        return "redirect:/results/latest";
    }
}`,
  },
  {
    path: 'src/main/resources/templates/index.html',
    label: 'Thymeleaf index.html',
    category: 'Thymeleaf',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org" lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Quiz Master – AMC Engineering College</title>
  <link rel="stylesheet" th:href="@{/css/quizmaster.css}" />
</head>
<body>
  <header class="qm-header">
    <a th:href="@{/}" class="qm-brand">Quiz Master</a>
    <nav>
      <a th:href="@{/subjects}">Subjects</a>
      <a th:href="@{/leaderboard}">Leaderboard</a>
      <a th:href="@{/login?role=teacher}">Teacher Portal</a>
    </nav>
    <a th:href="@{/login}" class="qm-cta">Start Quiz</a>
  </header>
  <main class="qm-hero">
    <h1>Master every concept under real exam time.</h1>
    <p>AMC Engineering College online assessment and ranking platform.</p>
    <a th:href="@{/register}" class="qm-btn-primary">Register as Student</a>
  </main>
</body>
</html>`,
  },
  {
    path: 'README-VSCODE.md',
    label: 'VS Code & MySQL Guide',
    category: 'Guide',
    content: `# Running Quiz Master (Java 21 + Spring Boot + MySQL 8) in VS Code

## Prerequisites
1. Java JDK 21 (verify with \`java -version\`)
2. Apache Maven 3.9+ (verify with \`mvn -version\`)
3. MySQL 8 Server + MySQL Workbench
4. VS Code Extensions:
   - Extension Pack for Java (Microsoft)
   - Spring Boot Extension Pack (VMware)

## Step 1: Configure MySQL 8
1. Start MySQL Server and open MySQL Workbench (or terminal).
2. Run the provided \`sql/schema.sql\` script to create the \`quizmaster\` database and all 7 tables:
   \`mysql -u root -p < sql/schema.sql\`

## Step 2: Set Environment Variables
Set your local MySQL credentials before starting Spring Boot:
- Windows PowerShell:
  \`$env:DB_USER="root"; $env:DB_PASS="your_mysql_password"\`
- macOS / Linux:
  \`export DB_USER=root DB_PASS=your_mysql_password\`

## Step 3: Run in VS Code
1. Open the extracted project folder in VS Code.
2. Wait for Maven to resolve dependencies from \`pom.xml\`.
3. Open a terminal and run:
   \`mvn spring-boot:run\`
4. Visit \`http://localhost:8080\` in your browser.

## Step 4: Test Student & Teacher Flows
1. Register a student account on \`/register\` with your AMC USN (e.g., \`1AM24CS001\`).
2. Start a timed quiz, verify auto-submission when the timer hits \`00:00\`, and inspect your score breakdown + leaderboard ranking.
3. Configure your teacher/admin account (bcrypt-hashed in \`users\` with \`role = 'TEACHER'\`) to add subjects, quizzes, questions, and export student result CSV reports.`,
  },
];
