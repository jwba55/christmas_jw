package dev.snowpost;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import static org.junit.jupiter.api.Assertions.*;

class MailboxTest {
    private static final String SAMPLE = "안녕!\n\n반가워~!!ㅎㅎ";
    private static final String KEY = "sample-test-only";

    @Test
    void remoteRequiresKeyAndPreservesTextExactly() throws IOException {
        var mail = new Mailbox(SAMPLE, KEY, true, null, "{}");
        assertEquals(403, mail.recipient("").getStatusCode().value());
        assertEquals("{}", mail.recipient(KEY).getBody());
        assertEquals(403, mail.deliver("").getStatusCode().value());
        assertNull(mail.deliver("wrong").getBody());
        assertEquals("no-store", mail.deliver(KEY).getHeaders().getCacheControl());
        assertEquals(SAMPLE, mail.deliver(KEY).getBody());
    }

    @Test
    void missingRemoteConfigurationFailsClosed() {
        assertThrows(IllegalStateException.class, () -> new Mailbox(SAMPLE, "", true, null, "{}"));
        assertThrows(IllegalStateException.class, () -> new Mailbox("", KEY, true, null, "{}"));
        assertThrows(IllegalStateException.class, () -> new Mailbox(SAMPLE, KEY, true, null, ""));
    }

    @Test
    void localFileIsReadOnlyWhenPresent(@TempDir Path dir) throws IOException {
        var file = dir.resolve("letter.txt");
        var empty = new Mailbox("", "", false, dir, "");
        assertEquals(503, empty.deliver("").getStatusCode().value());
        Files.writeString(file, SAMPLE);
        assertEquals(SAMPLE, new Mailbox("", "", false, dir, "").deliver("").getBody());
    }
}
