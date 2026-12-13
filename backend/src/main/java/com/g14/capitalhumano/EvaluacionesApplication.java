package com.g14.capitalhumano;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class EvaluacionesApplication {

	public static void main(String[] args) {
		// PostgreSQL puede rechazar el alias que usa Java en Windows.
		if ("America/Buenos_Aires".equals(TimeZone.getDefault().getID())) {
			TimeZone.setDefault(TimeZone.getTimeZone("America/Argentina/Buenos_Aires"));
		}
		// Permite resolver database/docker-compose.yml tanto si se ejecuta desde backend/ como desde la raíz.
		if (System.getProperty("spring.docker.compose.file") == null
				&& !Files.exists(Path.of("../database/docker-compose.yml"))
				&& Files.exists(Path.of("database/docker-compose.yml"))) {
			System.setProperty("spring.docker.compose.file", "database/docker-compose.yml");
		}
		SpringApplication.run(EvaluacionesApplication.class, args);
	}

}
