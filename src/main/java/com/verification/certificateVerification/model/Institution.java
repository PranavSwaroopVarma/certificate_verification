package com.verification.certificateVerification.model;

import jakarta.persistence.*;
import java.util.Set;

@Entity
public class Institution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String contactEmail;
    private String website;

    @OneToOne
    @JoinColumn(name = "user_id")
    private User user; // The user account associated with this institution

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
