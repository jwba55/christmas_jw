package dev.snowpost;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
class Mailbox {
    private final String letter;
    private final String recipient;
    private final byte[] key;

    Mailbox(@Value("${card.letter:}") String content,
            @Value("${card.key:}") String accessKey,
            @Value("${card.public-host:false}") boolean publicHost,
            @Value("${card.directory:private}") Path directory,
            @Value("${card.recipient:}") String profile) throws IOException {
        // The Docker image contains neither the letter nor a fallback access key.
        if (publicHost && (!accessKey.matches("[A-Za-z0-9_-]{16,64}") || content.isBlank() || profile.isBlank())) {
            throw new IllegalStateException("Set CARD_KEY, CARD_RECIPIENT and CARD_LETTER for this deployment.");
        }
        this.key = accessKey.getBytes(UTF_8);
        this.letter = read(content, directory, "letter.txt");
        this.recipient = read(profile, directory, "recipient.json");
    }

    private String read(String content, Path directory, String filename) throws IOException {
        if (!content.isBlank()) return content;
        Path file = directory.resolve(filename);
        return Files.isRegularFile(file) ? Files.readString(file) : "";
    }

    @GetMapping("/api/health")
    String health() {
        return letter.isBlank() || recipient.isBlank() ? "empty" : "ready";
    }

    @GetMapping(value = "/api/recipient", produces = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<String> recipient(@RequestHeader(value = "X-Gift-Key", defaultValue = "") String submitted) {
        return deliverIfAuthorized(submitted, recipient);
    }

    @GetMapping(value = "/api/letter", produces = MediaType.TEXT_PLAIN_VALUE + ";charset=UTF-8")
    ResponseEntity<String> deliver(@RequestHeader(value = "X-Gift-Key", defaultValue = "") String submitted) {
        return deliverIfAuthorized(submitted, letter);
    }

    private ResponseEntity<String> deliverIfAuthorized(String submitted, String body) {
        if (key.length > 0 && !MessageDigest.isEqual(key, submitted.getBytes(UTF_8))) {
            return ResponseEntity.status(403).cacheControl(CacheControl.noStore()).build();
        }
        if (body.isBlank()) {
            return ResponseEntity.status(503).cacheControl(CacheControl.noStore()).build();
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
