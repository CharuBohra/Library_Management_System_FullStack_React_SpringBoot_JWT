# ---------- Stage 1: build the jar ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Dependencies first (they rarely change) → cached between builds
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

# Source code last (it changes often)
COPY src ./src
RUN ./mvnw -B package -DskipTests

# ---------- Stage 2: run it ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Run as a normal user, not root
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build /app/target/library-management-system-0.0.1-SNAPSHOT.jar app.jar
USER app

EXPOSE 8090
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=65", "-XX:+UseSerialGC", "-jar", "app.jar"]