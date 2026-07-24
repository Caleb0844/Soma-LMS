package com.emC;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SomaLmsApplication {
	public static void main(String[] args) {
		SpringApplication.run(SomaLmsApplication.class, args);
	}
}