# CivicCommit Verification Workflows

## Overview

CivicCommit implements a two-tier verification system to ensure accountability and authenticity:

1. **Role Verification** - Validates that users are who they claim to be
2. **Statement Verification** - Validates that political statements are authentic and properly attributed

Both verification processes are recorded immutably on the Golem Base blockchain, creating a transparent and tamper-proof audit trail.

---

## Role Verification

### Purpose

Role verification establishes a user's identity and credentials within the CivicCommit ecosystem. Once verified, users can submit statements under their verified role, lending credibility and accountability to their commitments.

### Available Roles

- **Politician** - Elected officials, candidates, party members
- **Organization** - Political parties, foundations, think tanks
- **Journalist** - Media professionals, reporters, editors
- **NGO** - Non-governmental organizations, civil society groups
- **Activist** - Community organizers, advocacy leaders
- **Citizen** - General public members
- **Developer** - Platform contributors, technical staff
- **Anonymous** - Users who prefer not to disclose identity

### Role Verification Lifecycle

#### 1. Submission Phase

**Who:** Any user with a wallet address  
**Action:** Submit verification request via the platform

**Requirements:**
- Connected wallet address
- Selected role to verify
- Proof of identity/credentials
- Duration period (30-365 days)

**Proof Examples by Role:**
- **Politicians:** Government ID, official social media links, party membership cards
- **Organizations:** Registration documents, official website, tax ID
- **Journalists:** Press credentials, published work portfolio, media organization affiliation
- **NGOs:** Registration certificate, official documentation, board member information
- **Activists:** Community references, campaign documentation, public records
- **Citizens:** Government-issued ID, address verification
- **Developers:** GitHub profile, contribution history, technical credentials

#### 2. Review Phase

**Who:** Authorized verifiers (platform administrators)  
**Action:** Review submission and supporting evidence

**Verification Criteria:**

All roles must demonstrate:
- **Authenticity** - Documents and credentials are genuine
- **Identity Match** - Submitted information matches claimed identity
- **Current Status** - Credentials are active and up-to-date
- **No Conflicts** - No evidence of fraud or misrepresentation

Role-specific criteria:
- **Politicians:** Active in political arena, verifiable public record
- **Organizations:** Legally registered, active operations
- **Journalists:** Active media work, professional affiliation
- **NGOs:** Registered entity, demonstrated public service
- **Activists:** Documented community involvement
- **Citizens:** Basic identity verification
- **Developers:** Demonstrated technical contributions

#### 3. Decision Phase

**Outcomes:**

**✓ VERIFIED**
- User gains verified badge for the specified role
- Can submit statements under verified identity
- Verification valid for specified duration (up to 365 days)
- Recorded on blockchain with timestamp and verifier address

**✗ REJECTED**
- Verification request denied with reason provided
- User can resubmit with additional documentation
- Rejection reason recorded for transparency

#### 4. Maintenance Phase

**Verification Expiry:**
- All verifications have expiration dates (30-365 days)
- Users receive notification before expiration
- Must re-verify to maintain verified status

**Revocation:**
- Verifiers can revoke verification if:
  - Fraud or misrepresentation discovered
  - User no longer meets role criteria
  - Terms of service violation
- Revocation recorded on blockchain with reason

### Who Can Verify Roles?

**Authorized Verifiers:**
- Platform administrators with verifier privileges
- Designated trust authorities
- Community moderators (for certain roles)

**Verification Hierarchy:**
- High-risk roles (Politicians, Organizations) → Platform administrators only
- Medium-risk roles (Journalists, NGOs, Activists) → Senior verifiers
- Low-risk roles (Citizens, Developers) → Any authorized verifier

---

## Statement Verification

### Purpose

Statement verification ensures that political commitments submitted to the platform are authentic, properly attributed, and meet quality standards. This prevents spam, misattribution, and maintains platform integrity.

### Statement Verification Lifecycle

#### 1. Submission Phase

**Who:** Verified users (users with verified roles)  
**Action:** Submit political statement/commitment

**Statement Requirements:**
- Must be from verified user account
- Clear, specific political commitment
- Proper attribution to author
- Reasonable expiry period
- Optional: IPFS hash for additional documentation

**Initial Status:** All statements start as "PENDING"

#### 2. Validation Phase

**Who:** Statement verifiers (specialized role)  
**Action:** Review statement for authenticity and quality

**Validation Criteria:**

**Content Quality:**
- Statement is clear and specific
- Not spam or off-topic content
- Grammatically coherent
- Appropriate length and format

**Authenticity:**
- Matches submitter's verified role
- Properly attributed to correct person/organization
- No evidence of misattribution or fraud
- Supporting evidence provided (if applicable)

**Compliance:**
- Adheres to community guidelines
- No hate speech or harmful content
- Not duplicate of existing statement
- Appropriate for public record

#### 3. Decision Phase

**Outcomes:**

**✓ VALIDATED**
- Statement approved for public display
- Marked as "VERIFIED" on platform
- Appears in public registry
- Fully searchable and trackable
- Validation recorded with verifier notes

**✗ REJECTED**
- Statement removed from public view
- Marked as "REJECTED" with reason
- User notified of rejection reason
- Can appeal or resubmit with corrections

**Verifier Actions:**

1. **Full Review:**
   - Open statement in verification modal
   - Review all details and metadata
   - Add comprehensive validation/rejection notes
   - Confirm decision

2. **Quick Actions:**
   - Quick Validate (✓) - For clearly legitimate statements
   - Quick Reject (✗) - For obvious spam/violations
   - Include automatic default reasoning

#### 4. Post-Verification Phase

**Statement Lifecycle:**
- **Verified statements** remain in public registry
- **Rejected statements** hidden but recorded for auditing
- All verification decisions immutable on blockchain
- Users can track verification history

### Who Can Verify Statements?

**Statement Verifiers:**
- Designated platform moderators
- Trusted community members with verification privileges
- Platform administrators

**Verification Requirements:**
- Must have verifier role privileges
- Training on verification criteria
- Good standing in community
- No conflicts of interest

---

## Appeal & Rejection Process

### For Role Verification Rejections

**Appeal Process:**

1. **Review Rejection Reason**
   - Check verifier's notes for specific issues
   - Understand what documentation was insufficient

2. **Gather Additional Evidence**
   - Obtain missing documentation
   - Clarify ambiguous information
   - Strengthen proof of credentials

3. **Resubmit Request**
   - Submit new verification request
   - Include additional documentation
   - Reference previous rejection if relevant
   - Explain how issues were addressed

4. **Escalation (if needed)**
   - Contact platform support
   - Request review by senior verifier
   - Provide comprehensive explanation

### For Statement Verification Rejections

**Rejection Reasons:**
- **Content Quality Issues** - Unclear, spam, off-topic
- **Attribution Problems** - Misattribution, wrong author
- **Policy Violations** - Hate speech, harmful content
- **Duplicate Content** - Statement already exists
- **Insufficient Verification** - Cannot verify authenticity

**Resolution Options:**

1. **Correct and Resubmit**
   - Fix identified issues
   - Submit corrected statement
   - Include clarification notes

2. **Provide Additional Context**
   - Add supporting documentation
   - Include IPFS hash with evidence
   - Clarify attribution

3. **Appeal Decision**
   - Contact statement verification team
   - Request manual review
   - Provide justification for inclusion

---

## Blockchain Implementation

### Role Verification Entities

**Entity Type:** `user_verification`

**Stored Data:**
```
- Type: user_verification
- User wallet address
- Verified role
- Status (verified/rejected)
- Verifier address
- Verification reason/notes
- Timestamp
- Expiry date
- Duration (days)
```

### Statement Verification Entities

**Entity Type:** `statement_verification`

**Stored Data:**
```
- Type: statement_verification
- Statement entity key (reference)
- Status (verified/rejected)
- Verifier address
- Verification reason/notes
- Timestamp
- Verification date
```

### Query Capabilities

**Users can query:**
- Their own verification status
- Verification history
- Statement verification records
- Public verification statistics

**Verifiers can query:**
- Pending verification requests
- Verification history by user
- Verification history by verifier
- System-wide verification metrics

---

## Best Practices

### For Users Submitting Verifications

1. **Provide Complete Documentation**
   - Submit all required proof upfront
   - Use clear, high-quality scans/photos
   - Include multiple forms of evidence

2. **Be Accurate**
   - Only claim roles you can verify
   - Provide truthful information
   - Keep credentials current

3. **Be Patient**
   - Verification takes time
   - Allow 3-5 business days for review
   - Check status regularly

### For Users Submitting Statements

1. **Write Clear Statements**
   - Be specific about commitments
   - Use proper grammar and formatting
   - Include relevant context

2. **Provide Attribution**
   - Ensure proper author credit
   - Include dates and sources
   - Add supporting documentation

3. **Follow Guidelines**
   - Review content policy
   - Avoid spam or duplicates
   - Respect community standards

### For Verifiers

1. **Be Thorough**
   - Review all submitted evidence
   - Check for inconsistencies
   - Verify external sources

2. **Be Fair**
   - Apply criteria consistently
   - Avoid bias or favoritism
   - Document decisions clearly

3. **Be Transparent**
   - Provide clear rejection reasons
   - Offer guidance for resubmission
   - Maintain professional standards

4. **Be Responsive**
   - Process requests promptly
   - Respond to appeals quickly
   - Communicate with users

---

## Technical Architecture

### Role Verification Database Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     ROLE VERIFICATION FLOW                       │
└─────────────────────────────────────────────────────────────────┘

STEP 1: USER SUBMITS VERIFICATION REQUEST
┌──────────────────────────────────────┐
│  User Interface                      │
│  - Select role                       │
│  - Upload proof                      │
│  - Set duration (30-365 days)        │
└──────────────┬───────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  submitVerificationQuery()           │
│  Creates: verification_query entity  │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: verification_query Entity                       │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "verification_query"                                  │
│  role: "politician" (or other role)                          │
│  wallet_address: "0xABC123..."                               │
│  status: "pending"                                           │
│  timestamp: 1698765432000                                    │
│  expiry: 1709865432000                                       │
│  content: "Proof text / documentation"                       │
└─────────────────────────────────────────────────────────────┘

STEP 2: VERIFIER REVIEWS REQUEST
┌──────────────────────────────────────┐
│  Verifier Dashboard                  │
│  - getVerificationQueries()          │
│  - Displays pending requests         │
└──────────────┬───────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  Query: type="verification_query"    │
│         status="pending"             │
│  Returns: All pending requests       │
└──────────────┬───────────────────────┘
               ↓
        [VERIFIER DECISION]

STEP 3A: VERIFICATION APPROVED ✓
┌──────────────────────────────────────┐
│  createUserVerification()            │
│  Creates: user_verification entity   │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: user_verification Entity                        │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "user_verification"                                   │
│  user_wallet_address: "0xABC123..."                          │
│  role: "politician"                                          │
│  status: "verified" ✓                                        │
│  verifier_addr: "0xDEF456..."                                │
│  verification_reason: "Valid credentials provided"           │
│  timestamp: 1698765999000                                    │
│  verified_on: 1698765999000                                  │
│  expiry: 1730301999000 (1 year later)                        │
└─────────────────────────────────────────────────────────────┘

STEP 3B: VERIFICATION REJECTED ✗
┌──────────────────────────────────────┐
│  createUserVerification()            │
│  Creates: user_verification entity   │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: user_verification Entity                        │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "user_verification"                                   │
│  user_wallet_address: "0xABC123..."                          │
│  role: "politician"                                          │
│  status: "rejected" ✗                                        │
│  verifier_addr: "0xDEF456..."                                │
│  verification_reason: "Insufficient proof of credentials"    │
│  timestamp: 1698765999000                                    │
└─────────────────────────────────────────────────────────────┘

STEP 4: USER CHECKS STATUS
┌──────────────────────────────────────┐
│  getUserVerificationStatus()         │
│  Query: user_wallet_address="0x..."  │
└──────────────┬───────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  Returns: Latest verification entity │
│  Status: "verified" or "rejected"    │
└──────────────────────────────────────┘
```

### Statement Verification Database Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                   STATEMENT VERIFICATION FLOW                    │
└─────────────────────────────────────────────────────────────────┘

STEP 1: VERIFIED USER SUBMITS STATEMENT
┌──────────────────────────────────────┐
│  Statement Submission Form           │
│  - Write statement                   │
│  - Add metadata                      │
│  - Set expiry                        │
└──────────────┬───────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  submitStatement()                   │
│  Creates: statement entity           │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: statement Entity                                │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "statement"                                           │
│  role: "politician"                                          │
│  author: "John Doe"                                          │
│  submitter_addr: "0xABC123..."                               │
│  verification_status: "pending" ⏳                           │
│  timestamp: 1698765432000                                    │
│  expiry: 1730301432000                                       │
│  content: "I commit to reducing taxes by 10%..."            │
│  entityKey: "0xSTATEMENT123..."                              │
└─────────────────────────────────────────────────────────────┘

STEP 2: STATEMENT APPEARS IN VERIFIER DASHBOARD
┌──────────────────────────────────────┐
│  Statement Verifier Dashboard        │
│  - getProjectEntities()              │
│  - filterPendingStatements()         │
└──────────────┬───────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  Query: type="statement"             │
│         verification_status="pending"│
│  Returns: All pending statements     │
└──────────────┬───────────────────────┘
               ↓
        [VERIFIER REVIEWS]
        - Check content quality
        - Verify authenticity
        - Review author attribution

STEP 3A: STATEMENT VALIDATED ✓
┌──────────────────────────────────────┐
│  createStatementVerification()       │
│  Creates: statement_verification     │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: statement_verification Entity                   │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "statement_verification"                              │
│  statement_entity_key: "0xSTATEMENT123..."                   │
│  status: "verified" ✓                                        │
│  verifier_addr: "0xVERIFIER789..."                           │
│  verification_reason: "Statement validated and approved"     │
│  timestamp: 1698766000000                                    │
│  verified_on: 1698766000000                                  │
└─────────────────────────────────────────────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  getStatementVerificationStatus()    │
│  Looks up latest verification        │
│  Returns: "verified"                 │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  ORIGINAL STATEMENT (Display Updated)                        │
├─────────────────────────────────────────────────────────────┤
│  verification_status: "verified" ✓                           │
│  (Shown in public registry)                                  │
└─────────────────────────────────────────────────────────────┘

STEP 3B: STATEMENT REJECTED ✗
┌──────────────────────────────────────┐
│  createStatementVerification()       │
│  Creates: statement_verification     │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN: statement_verification Entity                   │
├─────────────────────────────────────────────────────────────┤
│  project: "CivicCommit"                                      │
│  type: "statement_verification"                              │
│  statement_entity_key: "0xSTATEMENT123..."                   │
│  status: "rejected" ✗                                        │
│  verifier_addr: "0xVERIFIER789..."                           │
│  verification_reason: "Insufficient proof of authenticity"   │
│  timestamp: 1698766000000                                    │
└─────────────────────────────────────────────────────────────┘
               ↓
┌──────────────────────────────────────┐
│  getStatementVerificationStatus()    │
│  Returns: "rejected"                 │
└──────────────┬───────────────────────┘
               ↓
┌─────────────────────────────────────────────────────────────┐
│  ORIGINAL STATEMENT (Display Updated)                        │
├─────────────────────────────────────────────────────────────┤
│  verification_status: "rejected" ✗                           │
│  (Hidden from public registry)                               │
└─────────────────────────────────────────────────────────────┘
```

### Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                   ENTITY RELATIONSHIPS                           │
└─────────────────────────────────────────────────────────────────┘

USER (Wallet Address: 0xABC123...)
    │
    ├─── submits ──→ verification_query
    │                 - role: "politician"
    │                 - status: "pending"
    │                 - proof: [documentation]
    │                      │
    │                      │ reviewed by
    │                      ↓
    │                 VERIFIER (0xDEF456...)
    │                      │
    │                      │ creates
    │                      ↓
    └─── has ──────→ user_verification
                      - role: "politician"
                      - status: "verified" ✓
                      - expiry: 2025-12-31
                           │
                           │ enables
                           ↓
                      CAN SUBMIT STATEMENTS
                           │
                           ↓
┌────────────────────────────────────────────────────────┐
│  statement (Entity Key: 0xSTATEMENT123...)             │
│  - author: "John Doe"                                  │
│  - submitter_addr: "0xABC123..."                       │
│  - verification_status: "pending"                      │
│  - content: "I commit to..."                           │
└────────────┬───────────────────────────────────────────┘
             │
             │ reviewed by
             ↓
        STATEMENT VERIFIER (0xVERIFIER789...)
             │
             │ creates
             ↓
┌────────────────────────────────────────────────────────┐
│  statement_verification                                │
│  - statement_entity_key: "0xSTATEMENT123..."           │
│  - status: "verified" ✓                                │
│  - verifier_addr: "0xVERIFIER789..."                   │
│  - verification_reason: "Approved"                     │
└────────────────────────────────────────────────────────┘
             │
             │ updates display of
             ↓
        STATEMENT now shows "verified" ✓
```

### Query Logic Explained

```
┌─────────────────────────────────────────────────────────────────┐
│              HOW VERIFICATION STATUS IS DETERMINED               │
└─────────────────────────────────────────────────────────────────┘

CHECKING USER'S ROLE VERIFICATION:
═══════════════════════════════════

getUserVerifiedRole("0xABC123...")
    │
    ├─→ Query blockchain for:
    │   type="user_verification"
    │   user_wallet_address="0xABC123..."
    │
    ├─→ Filter results:
    │   - status = "verified"
    │   - expiry > current_time (not expired)
    │
    ├─→ Find most recent:
    │   - Sort by timestamp DESC
    │   - Take first result
    │
    └─→ Return role or null
        ✓ "politician" (if verified)
        ✗ null (if not verified or expired)


CHECKING STATEMENT'S VERIFICATION STATUS:
═════════════════════════════════════════

getStatementVerificationStatus("0xSTATEMENT123...")
    │
    ├─→ Query blockchain for:
    │   type="statement_verification"
    │   statement_entity_key="0xSTATEMENT123..."
    │
    ├─→ Find most recent verification:
    │   - Sort by timestamp DESC
    │   - Take first result
    │
    └─→ Return status
        ✓ "verified" (if validation entity exists with status="verified")
        ✗ "rejected" (if validation entity exists with status="rejected")
        ⏳ "pending" (if no validation entity exists yet)


WHY THIS DESIGN?
════════════════

1. IMMUTABILITY: Once written, entities never change
   - New entities are created for updates
   - Full audit trail preserved

2. MULTIPLE VERIFICATIONS: A statement can have multiple verification attempts
   - Latest verification wins
   - History preserved for transparency

3. DECENTRALIZED: No central database to corrupt
   - All data on blockchain
   - Anyone can verify queries

4. TRANSPARENT: All verification decisions public
   - Verifier addresses recorded
   - Timestamps show verification timeline
   - Reasons documented
```

### Data Integrity

- All verification records immutable
- Timestamp-based audit trail
- Cryptographic wallet signatures
- Transparent query system
- No central authority can alter records

---

## Frequently Asked Questions

**Q: How long does verification take?**  
A: Role verification typically takes 3-5 business days. Statement verification usually completes within 24-48 hours.

**Q: Can I have multiple verified roles?**  
A: No

**Q: What if my verification expires?**  
A: You'll need to re-verify before you can submit new statements under that role. Existing statements remain valid.

**Q: Can I appeal a rejection?**  
A: Yes hopefully

**Q: Are verification decisions public?**  
A: Verification statuses are public on the blockchain. However, sensitive personal information in proof documents is not publicly displayed.

**Q: Can verifiers be verified?**  
A: Yes, verifiers undergo their own verification process and are held to high accountability standards.

**Q: What prevents verifier abuse?**  
A: All verification decisions are recorded on-chain with verifier addresses. The community can audit verifier activity, and abusive verifiers can be removed.

---

## Contact & Support

For verification assistance:
- Platform support: [support contact]
- Verification questions: [verification team contact]
- Technical issues: [technical support contact]

---

*Last Updated: October 28, 2025*  
*Version: 1.0*