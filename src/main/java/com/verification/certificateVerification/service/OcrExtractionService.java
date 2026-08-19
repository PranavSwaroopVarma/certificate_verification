package com.verification.certificateVerification.service;

import net.sourceforge.tess4j.ITesseract;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class OcrExtractionService {

    private static final Logger log = LoggerFactory.getLogger(OcrExtractionService.class);

    // Common Tesseract paths on Windows
    private static final String[] TESSERACT_PATHS = {
            "C:\\Program Files\\Tesseract-OCR\\tessdata",
            "C:\\Program Files (x86)\\Tesseract-OCR\\tessdata"
    };

    /**
     * Extracts text and maps it to dynamic fields.
     */
    public Map<String, String> extractDynamicFields(MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String text = "";

        if (filename.endsWith(".pdf")) {
            text = extractFromPdf(file);
        } else if (filename.endsWith(".png") || filename.endsWith(".jpg") || filename.endsWith(".jpeg")) {
            text = extractFromImage(file);
        } else {
            throw new IllegalArgumentException("Unsupported file format for extraction.");
        }

        if (text == null || text.trim().isEmpty()) {
            throw new RuntimeException("Certificate information could not be extracted completely. Please upload a clearer document.");
        }

        return parseDynamicFields(text);
    }

    private String extractFromPdf(MultipartFile file) throws IOException {
        File tempFile = createTempFile(file);
        try (PDDocument document = Loader.loadPDF(tempFile)) {
            PDFTextStripper pdfStripper = new PDFTextStripper();
            String text = pdfStripper.getText(document);

            // If the PDF is a scanned image, the extracted text will be very short or empty
            if (text == null || text.trim().length() < 20) {
                log.info("PDF text extraction resulted in too little text. Falling back to OCR...");
                org.apache.pdfbox.rendering.PDFRenderer pdfRenderer = new org.apache.pdfbox.rendering.PDFRenderer(document);
                if (document.getNumberOfPages() > 0) {
                    java.awt.image.BufferedImage bim = pdfRenderer.renderImageWithDPI(0, 300, org.apache.pdfbox.rendering.ImageType.RGB);
                    ITesseract tesseract = getTesseractInstance();
                    try {
                        return tesseract.doOCR(bim);
                    } catch (TesseractException e) {
                        log.error("OCR Extraction on PDF failed", e);
                        throw new RuntimeException("Certificate information could not be extracted completely from PDF. OCR Failed.");
                    }
                }
            }
            return text;
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }

    private String extractFromImage(MultipartFile file) throws IOException {
        File tempFile = createTempFile(file);
        try {
            ITesseract tesseract = getTesseractInstance();
            return tesseract.doOCR(tempFile);
        } catch (TesseractException e) {
            log.error("OCR Extraction failed", e);
            throw new RuntimeException("Certificate information could not be extracted completely. OCR Failed.");
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }

    private ITesseract getTesseractInstance() {
        ITesseract tesseract = new Tesseract();
        boolean found = false;
        
        // Check environment variable first
        String tessDataEnv = System.getenv("TESSDATA_PREFIX");
        if (tessDataEnv != null && new File(tessDataEnv).exists()) {
            tesseract.setDatapath(tessDataEnv);
            found = true;
        } else {
            // Check default paths
            for (String path : TESSERACT_PATHS) {
                if (new File(path).exists()) {
                    tesseract.setDatapath(path);
                    found = true;
                    break;
                }
            }
        }

        if (!found) {
            throw new RuntimeException("Tesseract OCR is not installed or configured correctly. " +
                    "Please install Tesseract OCR on Windows and ensure the tessdata path is correct.");
        }

        tesseract.setLanguage("eng");
        return tesseract;
    }

    private File createTempFile(MultipartFile file) throws IOException {
        File tempFile = File.createTempFile("cert-", "-" + file.getOriginalFilename());
        file.transferTo(tempFile);
        return tempFile;
    }

    /**
     * Parses the raw text using dynamic context rules, document classification,
     * section parsing (marksheets, resumes), and heuristic key-value extraction.
     */
    public Map<String, String> parseDynamicFields(String rawText) {
        log.info("RAW EXTRACTED TEXT:\n{}", rawText);
        Map<String, String> fields = new HashMap<>();
        if (rawText == null || rawText.trim().isEmpty()) {
            return fields;
        }

        String lowerRaw = rawText.toLowerCase();
        String[] lines = rawText.split("\\r?\\n");

        // 1. Detect Document Type
        String documentType = detectDocumentType(lowerRaw, lines);
        fields.put("documentType", documentType);

        // 2. Extract Organization / Company / Institution
        String org = extractOrganization(lines, lowerRaw);
        if (!org.isEmpty()) {
            fields.put("organization", org);
        }

        // 3. Extract Certificate / Document Title
        String title = extractCertificateTitle(lines, lowerRaw, documentType);
        if (!title.isEmpty()) {
            fields.put("certificateTitle", title);
        }

        // 4. Extract Recipient / Student Name
        String recipient = extractRecipientName(lines, lowerRaw);
        if (!recipient.isEmpty()) {
            fields.put("recipientName", recipient);
        }

        // 5. Extract Course / Training / Program
        String course = extractCourseName(lines, lowerRaw);
        if (!course.isEmpty()) {
            fields.put("courseName", course);
        }

        // 6. Extract Dates
        String issueDate = extractIssueDate(lines, lowerRaw);
        if (!issueDate.isEmpty()) {
            fields.put("issueDate", issueDate);
        }

        // 7. Extract Certificate ID / Reference Number
        String certId = extractCertificateId(lines, lowerRaw);
        if (!certId.isEmpty()) {
            fields.put("certificateId", certId);
        }

        // 8. Extract Issuer & Designation
        extractIssuerInfo(lines, lowerRaw, fields);

        // 9. Extract Grades / Percentage / CGPA
        extractGradeInfo(lines, lowerRaw, fields);

        // 10. Document-Specific Parsing: Marksheets & Resumes
        if ("MARKSHEET".equals(documentType)) {
            parseMarksheetDetails(lines, lowerRaw, fields);
        } else if ("RESUME".equals(documentType)) {
            parseResumeDetails(lines, lowerRaw, fields);
        }

        // 11. Generic Key-Value Extraction for remaining key: value lines
        parseGenericKeyValues(lines, fields);

        return fields;
    }

    private String detectDocumentType(String lowerRaw, String[] lines) {
        if (lowerRaw.contains("mark sheet") || lowerRaw.contains("marksheet") || lowerRaw.contains("statement of marks") || lowerRaw.contains("grade card")) {
            if (lowerRaw.contains("10th") || lowerRaw.contains("ssc") || lowerRaw.contains("secondary school")) return "10TH_MARKSHEET";
            if (lowerRaw.contains("12th") || lowerRaw.contains("intermediate") || lowerRaw.contains("higher secondary") || lowerRaw.contains("junior college")) return "INTERMEDIATE_MARKSHEET";
            if (lowerRaw.contains("b.tech") || lowerRaw.contains("degree") || lowerRaw.contains("bachelor") || lowerRaw.contains("b.e")) return "DEGREE_MARKSHEET";
            if (lowerRaw.contains("diploma")) return "DIPLOMA_MARKSHEET";
            if (lowerRaw.contains("m.tech") || lowerRaw.contains("master") || lowerRaw.contains("m.e")) return "MTECH_MARKSHEET";
            return "MARKSHEET";
        }
        if (lowerRaw.contains("resume") || lowerRaw.contains("curriculum vitae") || lowerRaw.contains("c.v.") || (lowerRaw.contains("education") && lowerRaw.contains("skills") && lowerRaw.contains("experience"))) {
            return "RESUME";
        }
        if (lowerRaw.contains("internship") || lowerRaw.contains("intern ")) {
            return "INTERNSHIP_CERTIFICATE";
        }
        if (lowerRaw.contains("training") || lowerRaw.contains("workshop") || lowerRaw.contains("bootcamp")) {
            return "TRAINING_CERTIFICATE";
        }
        if (lowerRaw.contains("experience certificate") || lowerRaw.contains("relieving letter") || lowerRaw.contains("service certificate") || (lowerRaw.contains("worked as") && lowerRaw.contains("employment"))) {
            return "EXPERIENCE_CERTIFICATE";
        }
        if (lowerRaw.contains("oracle") || lowerRaw.contains("microsoft") || lowerRaw.contains("aws") || lowerRaw.contains("google") || lowerRaw.contains("cisco") || lowerRaw.contains("ibm") || lowerRaw.contains("professional certification")) {
            return "PROFESSIONAL_CERTIFICATE";
        }
        if (lowerRaw.contains("course") && (lowerRaw.contains("completion") || lowerRaw.contains("successfully"))) {
            return "COURSE_CERTIFICATE";
        }
        if (lowerRaw.contains("degree") || lowerRaw.contains("bachelor") || lowerRaw.contains("b.tech") || lowerRaw.contains("m.tech") || lowerRaw.contains("b.e") || lowerRaw.contains("m.e") || lowerRaw.contains("phd")) {
            return "DEGREE_CERTIFICATE";
        }
        if (lowerRaw.contains("diploma")) {
            return "DIPLOMA_CERTIFICATE";
        }
        if (lowerRaw.contains("certificate of completion") || lowerRaw.contains("certified")) {
            return "COURSE_CERTIFICATE";
        }
        if (lowerRaw.contains("achievement") || lowerRaw.contains("appreciation") || lowerRaw.contains("award")) {
            return "ACHIEVEMENT_CERTIFICATE";
        }
        if (lowerRaw.contains("participation") || lowerRaw.contains("attended")) {
            return "PARTICIPATION_CERTIFICATE";
        }
        if (lowerRaw.contains("provisional")) return "PROVISIONAL_CERTIFICATE";
        if (lowerRaw.contains("bonafide")) return "BONAFIDE_CERTIFICATE";
        if (lowerRaw.contains("transfer certificate")) return "TRANSFER_CERTIFICATE";
        if (lowerRaw.contains("migration certificate")) return "MIGRATION_CERTIFICATE";
        if (lowerRaw.contains("academic transcript")) return "ACADEMIC_TRANSCRIPT";
        if (lowerRaw.contains("certificate") || lowerRaw.contains("certified")) {
            return "OTHER_CERTIFICATE";
        }
        return "OTHER_DOCUMENT";
    }

    private String extractOrganization(String[] lines, String lowerRaw) {
        String[] wellKnownOrgs = {"Oracle", "Microsoft", "Google", "Amazon", "IBM", "Coursera", "Udemy", "edX", "Stanford", "Harvard", "MIT", "NPTEL", "IIT", "NIT"};
        for (String org : wellKnownOrgs) {
            if (lowerRaw.contains(org.toLowerCase())) {
                return org;
            }
        }
        for (String line : lines) {
            String trimmed = line.trim();
            String lower = trimmed.toLowerCase();
            if (lower.contains("university") || lower.contains("college") || lower.contains("institute") ||
                lower.contains("school") || lower.contains("academy") || lower.contains("technologies") ||
                lower.contains("corporation") || lower.contains("inc.") || lower.contains("ltd")) {
                if (trimmed.length() > 3 && trimmed.length() < 80 && !lower.contains("this is to certify")) {
                    return trimmed;
                }
            }
        }
        if (lines.length > 0 && lines[0].trim().length() > 3 && lines[0].trim().length() < 50) {
            return lines[0].trim();
        }
        return "";
    }

    private String extractCertificateTitle(String[] lines, String lowerRaw, String documentType) {
        for (String line : lines) {
            String trimmed = line.trim();
            String lower = trimmed.toLowerCase();
            if (lower.contains("certificate of") || lower.contains("statement of marks") ||
                lower.contains("mark sheet") || lower.contains("curriculum vitae") ||
                lower.contains("certificate of completion") || lower.contains("certificate of achievement") ||
                lower.contains("certificate of participation") || lower.equalsIgnoreCase("certificate")) {
                return trimmed;
            }
        }
        return documentType.replace("_", " ");
    }

    private String extractRecipientName(String[] lines, String lowerRaw) {
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            String lower = line.toLowerCase();

            if (lower.contains("name:") || lower.contains("student name:") || lower.contains("candidate name:") || lower.contains("recipient:") || lower.contains("holder name:") || lower.contains("name of candidate:") || lower.contains("name of student:") || lower.contains("full name:") || lower.contains("recipient name:")) {
                String val = extractValueAfterColon(line);
                if (!val.isEmpty()) return cleanExtractedName(val);
            }

            if (lower.contains("awarded to") || lower.contains("presented to") || lower.contains("this is to certify that") || lower.contains("this certificate is awarded to") || lower.contains("certified to") || lower.contains("certifies that")) {
                String after = line.replaceAll("(?i).*(awarded to|presented to|this is to certify that|this certificate is awarded to|certified to|certifies that)\\s*", "").trim();
                if (after.length() > 2 && !after.contains(":")) {
                    return cleanExtractedName(after);
                }
                for (int j = i + 1; j < Math.min(lines.length, i + 3); j++) {
                    String nextLine = lines[j].trim();
                    if (!nextLine.isEmpty() && !nextLine.contains(":") && nextLine.length() < 60) {
                        return cleanExtractedName(nextLine);
                    }
                }
            }
        }
        return "";
    }

    private String cleanExtractedName(String name) {
        String[] stopWords = {
            "pursuing", "studying", "has successfully", "successfully completed", "completed",
            "who has", "of", "bachelor", "bachelors", "master", "masters", "degree",
            "b.tech", "m.tech", "b.e", "m.e", "engineering", "computer science",
            "department", "course", "certificate", "certification", "internship",
            "from", "at", "during", "is", "was", "for",
            "registration", "roll number", "student id", "candidate id"
        };
        
        // Remove titles if they exist at the beginning (optional, but requested to clean or extract properly. If we want to keep them, we shouldn't strip them completely. The prompt says "Clean titles: Mr. Ms. Mrs. Dr. as appropriate. Do not include the following sentence in the name." I'll strip them to normalize the name, or just let them be but ensure the rest of the sentence is cut). Let's strip them to be safe.
        String cleanName = name.replaceAll("(?i)^(mr\\.|ms\\.|mrs\\.|dr\\.|mr|ms|mrs|dr)\\s+", "").trim();
        
        String lower = cleanName.toLowerCase();
        int minIdx = cleanName.length();
        for (String sw : stopWords) {
            int idx = lower.indexOf(" " + sw + " ");
            if (idx != -1 && idx < minIdx) minIdx = idx;
            
            idx = lower.indexOf(" " + sw + ",");
            if (idx != -1 && idx < minIdx) minIdx = idx;

            idx = lower.indexOf(" " + sw + ".");
            if (idx != -1 && idx < minIdx) minIdx = idx;
        }
        
        if (minIdx < cleanName.length()) {
            cleanName = cleanName.substring(0, minIdx).trim();
        }
        
        // Remove trailing commas or periods
        cleanName = cleanName.replaceAll("[,\\.]+$", "").trim();
        return cleanName;
    }

    private String extractCourseName(String[] lines, String lowerRaw) {
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            String lower = line.toLowerCase();

            if (lower.contains("course:") || lower.contains("course :") || lower.contains("course-") || lower.contains("course -")) {
                String val = extractValueAfterColon(line);
                if (val.isEmpty()) {
                    val = line.replaceAll("(?i).*course\\s*[:\\-]?\\s*", "").trim();
                }
                if (!val.isEmpty()) return val;
            }
            if (lower.contains("program:") || lower.contains("training:") || lower.contains("subject:")) {
                String val = extractValueAfterColon(line);
                if (!val.isEmpty()) return val;
            }
            if (lower.startsWith("course")) {
                String val = line.replaceAll("(?i)^course\\s*[:\\-]?\\s*", "").trim();
                if (!val.isEmpty() && val.length() < 60) return val;
            }
            if (lower.contains("for successfully completing") || lower.contains("has completed the course") || lower.contains("completed the requirement for")) {
                for (int j = i; j < Math.min(lines.length, i + 3); j++) {
                    String nextLine = lines[j].trim();
                    String nextLower = nextLine.toLowerCase();
                    if (nextLower.contains("course") || nextLower.contains("oracle") || nextLower.contains("cloud") || nextLower.contains("science") || nextLower.contains("engineering") || nextLower.contains("tech")) {
                        return nextLine.replaceAll("(?i).*(completing|course|for)\\s*", "").trim();
                    }
                }
            }
        }
        return "";
    }

    private String extractIssueDate(String[] lines, String lowerRaw) {
        // Strict word boundary matching to ensure "Candidate" does not trigger "date" if OCR splits it like "Candi date"
        Pattern datePattern = Pattern.compile("(?i)(?<!candi\\s)\\b(date|issued on|completion date|date of issue|issue date)\\b\\s*[:\\-]?\\s*([A-Za-z0-9,\\s\\-/]+)");
        for (String line : lines) {
            Matcher m = datePattern.matcher(line);
            if (m.find()) {
                String d = m.group(2).trim();
                if (d.length() >= 6 && !d.toLowerCase().contains("candidate") && !d.toLowerCase().contains("student")) return d;
            }
        }
        Pattern rawDate = Pattern.compile("\\b(January|February|March|April|May|June|July|August|September|October|November|December)\\s+\\d{1,2},\\s+\\d{4}\\b", Pattern.CASE_INSENSITIVE);
        Matcher m2 = rawDate.matcher(rawRawDateText(lines));
        if (m2.find()) {
            return m2.group();
        }
        return "";
    }

    private String rawRawDateText(String[] lines) {
        StringBuilder sb = new StringBuilder();
        for (String l : lines) sb.append(l).append(" ");
        return sb.toString();
    }

    private String extractCertificateId(String[] lines, String lowerRaw) {
        // Avoid "Student ID" and "Candidate ID" being extracted as "ID"
        Pattern idPattern = Pattern.compile("(?i)(?<!student\\s)(?<!candidate\\s)\\b(certificate no|certificate number|cert id|credential id|registration no|roll no|roll number|id)\\b\\s*[:\\-]?\\s*([A-Za-z0-9\\-_/]+)");
        for (String line : lines) {
            String lowerLine = line.toLowerCase();
            // Explicit guard against false positives
            if (lowerLine.contains("student id") || lowerLine.contains("candidate id")) {
                continue;
            }
            Matcher m = idPattern.matcher(line);
            if (m.find()) {
                String idVal = m.group(2).trim();
                if (idVal.length() >= 2) return idVal;
            }
        }
        return "";
    }

    private void extractIssuerInfo(String[] lines, String lowerRaw, Map<String, String> fields) {
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            String lower = line.toLowerCase();
            if (lower.contains("issuer:") || lower.contains("signed by:") || lower.contains("instructor:") || lower.contains("instructor")) {
                String val = extractValueAfterColon(line);
                if (!val.isEmpty()) {
                    fields.put("issuerName", val);
                }
            }
            if (lower.contains("vice president") || lower.contains("senior vice president") || lower.contains("director") || lower.contains("principal") || lower.contains("dean") || lower.contains("head of department")) {
                fields.put("issuerDesignation", line);
                if (i > 0 && !fields.containsKey("issuerName")) {
                    String prev = lines[i - 1].trim();
                    if (!prev.contains(":") && prev.length() < 40) {
                        fields.put("issuerName", prev);
                    }
                }
            }
        }
    }

    private void extractGradeInfo(String[] lines, String lowerRaw, Map<String, String> fields) {
        for (String line : lines) {
            String lower = line.toLowerCase();
            if (lower.contains("grade:") || lower.contains("grade -") || lower.contains("grade =")) {
                String g = extractValueAfterColon(line);
                if (!g.isEmpty()) fields.put("grade", g);
            }
            if (lower.contains("percentage:") || lower.contains("percentage -")) {
                String p = extractValueAfterColon(line);
                if (!p.isEmpty()) fields.put("percentage", p);
            }
            if (lower.contains("cgpa:") || lower.contains("cgpa -") || lower.contains("sgpa:")) {
                String c = extractValueAfterColon(line);
                if (!c.isEmpty()) fields.put("cgpa", c);
            }
            if (lower.contains("total marks:") || lower.contains("total:")) {
                String tm = extractValueAfterColon(line);
                if (!tm.isEmpty()) fields.put("totalMarks", tm);
            }
        }
    }

    private void parseMarksheetDetails(String[] lines, String lowerRaw, Map<String, String> fields) {
        java.util.List<Map<String, String>> subjects = new java.util.ArrayList<>();
        Pattern subjectRowPattern = Pattern.compile("([A-Za-z0-9\\s\\-]{3,40})\\s+(\\d{1,3})\\s+([A-Za-z0-9\\+\\-]{1,4})");

        for (String line : lines) {
            String trimmed = line.trim();
            Matcher m = subjectRowPattern.matcher(trimmed);
            if (m.find()) {
                String subj = m.group(1).trim();
                String marks = m.group(2).trim();
                String grade = m.group(3).trim();

                if (!subj.equalsIgnoreCase("Total") && !subj.equalsIgnoreCase("Percentage") && subj.length() > 2) {
                    Map<String, String> row = new HashMap<>();
                    row.put("subject", subj);
                    row.put("marks", marks);
                    row.put("grade", grade);
                    subjects.add(row);
                }
            }
        }

        if (!subjects.isEmpty()) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                fields.put("subjectsJson", mapper.writeValueAsString(subjects));
            } catch (Exception e) {
                log.warn("Failed to serialize subjectsJson", e);
            }
        }
    }

    private void parseResumeDetails(String[] lines, String lowerRaw, Map<String, String> fields) {
        Map<String, Object> resumeMap = new HashMap<>();
        java.util.List<String> skills = new java.util.ArrayList<>();
        java.util.List<String> education = new java.util.ArrayList<>();
        java.util.List<String> experience = new java.util.ArrayList<>();
        java.util.List<String> projects = new java.util.ArrayList<>();
        java.util.List<String> certs = new java.util.ArrayList<>();

        String currentSection = "";

        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) continue;
            String lower = trimmed.toLowerCase();

            if (lower.equals("skills") || lower.equals("technical skills") || lower.startsWith("skills:")) {
                currentSection = "skills";
                if (trimmed.contains(":")) {
                    for (String s : extractValueAfterColon(trimmed).split("[,|•]")) {
                        if (!s.trim().isEmpty()) skills.add(s.trim());
                    }
                }
                continue;
            } else if (lower.equals("education") || lower.equals("academic background")) {
                currentSection = "education";
                continue;
            } else if (lower.equals("experience") || lower.equals("work experience") || lower.equals("employment history")) {
                currentSection = "experience";
                continue;
            } else if (lower.equals("projects") || lower.equals("key projects")) {
                currentSection = "projects";
                continue;
            } else if (lower.equals("certifications") || lower.equals("certificates")) {
                currentSection = "certifications";
                continue;
            }

            if ("skills".equals(currentSection)) {
                for (String s : trimmed.split("[,|•]")) {
                    if (!s.trim().isEmpty()) skills.add(s.trim());
                }
            } else if ("education".equals(currentSection)) {
                education.add(trimmed);
            } else if ("experience".equals(currentSection)) {
                experience.add(trimmed);
            } else if ("projects".equals(currentSection)) {
                projects.add(trimmed);
            } else if ("certifications".equals(currentSection)) {
                certs.add(trimmed);
            }
        }

        if (!skills.isEmpty()) resumeMap.put("skills", skills);
        if (!education.isEmpty()) resumeMap.put("education", education);
        if (!experience.isEmpty()) resumeMap.put("experience", experience);
        if (!projects.isEmpty()) resumeMap.put("projects", projects);
        if (!certs.isEmpty()) resumeMap.put("certifications", certs);

        if (!resumeMap.isEmpty()) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                fields.put("resumeJson", mapper.writeValueAsString(resumeMap));
            } catch (Exception e) {
                log.warn("Failed to serialize resumeJson", e);
            }
        }
    }

    private void parseGenericKeyValues(String[] lines, Map<String, String> fields) {
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.contains(":") && !trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
                int idx = trimmed.indexOf(':');
                if (idx > 0 && idx < trimmed.length() - 1) {
                    String key = trimmed.substring(0, idx).trim();
                    String val = trimmed.substring(idx + 1).trim();

                    // Prevent putting garbage generic keys by strictly enforcing title-case or known patterns
                    if (!key.isEmpty() && !val.isEmpty() && key.length() < 35 && key.matches("^[A-Z][a-zA-Z \\-\\.]{2,30}$")) {
                        String camelKey = toCamelCase(key);
                        if (!fields.containsKey(camelKey)) {
                            fields.put(camelKey, val);
                        }
                    }
                }
            }
        }
    }

    private String toCamelCase(String text) {
        String[] words = text.split("[ \\-\\.]");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            String word = words[i].trim();
            if (word.isEmpty()) continue;
            if (sb.length() == 0) {
                sb.append(word.toLowerCase());
            } else {
                sb.append(Character.toUpperCase(word.charAt(0)));
                if (word.length() > 1) {
                    sb.append(word.substring(1).toLowerCase());
                }
            }
        }
        return sb.toString();
    }

    private String extractValueAfterColon(String line) {
        int index = line.indexOf(':');
        if (index != -1 && index < line.length() - 1) {
            return line.substring(index + 1).trim();
        }
        return "";
    }
}
