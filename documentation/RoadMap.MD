# CivicCommit - Product Roadmap

## Overview
CivicCommit is a Web3-based political accountability platform powered by the Arkiv Rabdi L3 database chain, enabling verifiable tracking of political statements and commitments. This roadmap tracks shipped v2 capabilities and planned future improvements.

> **v2 Status (December 2026):** Shipped `civiccommit.v2.*` schemas, wallet-signed & rate-limited `/api/ipfs/upload` with magic-byte sniffing, public-by-design proof disclosures, multi-wallet support, TanStack Query cache + Arkiv live event sync, permissionless 182-day TTL extension (`extendEntity`), batch verification (`executeBatch`), promise outcome tracking, linked amendments, shareable `/statement/[key]` QR proof pages, public dossiers (`/profile/[address]`), and root-verifier revocation.

---

## Phase 1: Critical Architecture Improvements

### 1.1 Pagination & Query Optimization
**Priority: Critical**

- **Cursor-Based Pagination**
  - Implement pagination in `getProjectEntities()`
  - Support for limit and cursor parameters
  - Server-side or SDK-level implementation
  - Return format: `{ statements, nextCursor, hasMore }`

- **Smart Filtering at Query Level**
  - Move filtering from client-side to query level
  - Support combined filters (role + status + date)
  - Reduce data transfer by filtering before return
  - Cache frequently accessed queries

- **Performance Targets**
  - Load 50 statements per page (configurable)
  - First page load under 2 seconds
  - Support for lazy loading on scroll
  - Handle 100,000+ statements efficiently

### 1.2 Blockchain Indexer/Cache Layer
**Priority: High**

- **Off-Chain Indexing Service**
  - Separate service listening to blockchain events
  - Index all statements in fast database (PostgreSQL/MongoDB)
  - Real-time sync with blockchain
  - Periodic verification against blockchain for truth

- **Fast Query API**
  - RESTful API for complex queries
  - Full-text search capabilities
  - Aggregations and statistics
  - Geographic filtering
  - 100x faster than direct blockchain queries

- **Architecture Flow**
  ```
  Browser → API (reads from DB) → Blockchain (writes)
  Blockchain → Event Listener → Index Builder → DB
  ```

- **Features**
  - Complex filtering without client-side processing
  - Real-time updates via WebSocket
  - Query caching with Redis
  - Automatic cache invalidation

### 1.3 Enhanced IPFS Security
**Priority: High**

- **Encrypted Document Storage**
  - Implement client-side encryption before IPFS upload
  - Use wallet-based encryption keys for document security
  - Only authorized verifiers can decrypt verification documents

- **Automatic Document Deletion**
  - Auto-delete verification documents from IPFS after approval/rejection
  - Configurable retention period (e.g., 7-30 days)
  - Automated cleanup scripts for expired documents
  - Keep only document hash on-chain as proof of verification
  - Audit trail for file access and deletion

- **Private IPFS Gateway**
  - Migrate from public Pinata to private IPFS node
  - Implement access control for sensitive documents
  - Rate limiting and DDoS protection
  - Encrypted transmission (TLS)

### 1.2 Advanced Authentication
**Priority: Medium**

- **Multi-Signature Verification**
  - Require multiple verifiers to approve high-profile accounts
  - Configurable threshold (e.g., 2 of 3 verifiers must approve)
  - Enhanced security for politician and organization accounts

- **Two-Factor Authentication (2FA)**
  - Optional 2FA for high-security accounts
  - Email/SMS verification in addition to wallet signature
  - Recovery mechanisms for lost wallet access

---

## Phase 2: User Experience & Core Features

### 2.1 Notification System
**Priority: High**

- **Real-Time Notifications**
  - WebSocket connection for instant updates
  - Notification when verification is approved/rejected
  - Alerts when statements are verified/rejected
  - Updates when followed users post new statements
  - Notifications for statement amendments

- **Multi-Channel Delivery**
  - In-app notifications (bell icon with badge)
  - Email notifications
  - Push notifications (mobile & desktop)
  - SMS notifications (optional, premium)

- **User Preferences**
  - Granular notification settings per type
  - Frequency control: instant, daily digest, weekly summary
  - Channel preferences per notification type
  - Mute/unmute specific users or topics
  - Do not disturb hours

- **Notification Types**
  - Verification status updates
  - Statement verification updates
  - New statements from followed users
  - Replies or mentions
  - Milestone achievements (badges earned)
  - Trust token changes
  - Expiring statements reminder

### 2.2 Statement Drafts System
**Priority: Medium**

- **Draft Management**
  - Save statements as drafts before submission
  - Multiple drafts per user
  - Auto-save every 30 seconds
  - Draft versioning and history
  - Restore from previous versions

- **Storage Options**
  - localStorage for quick access
  - Optional backend storage for cross-device sync
  - Export drafts as JSON
  - Import drafts from file

- **Collaboration Features**
  - Share draft link for feedback
  - Comment on drafts (private collaboration)
  - Track changes and suggestions
  - Co-authoring support

- **Draft Metadata**
  - Last edited timestamp
  - Character/word count
  - Estimated gas fees
  - Validation warnings before submission

### 2.3 Mobile Application
**Priority: High**

- **React Native Mobile App**
  - Full-featured mobile app for iOS and Android
  - WalletConnect integration for mobile wallet support
  - Push notifications for verification status updates
  - Offline statement drafting with queued submission

### 2.4 Enhanced Public Directory
**Priority: Medium**

- **Advanced Analytics Dashboard**
  - Visualize statement trends over time
  - Track politician promise fulfillment rates
  - Compare statements across different politicians/organizations
  - Export data for research purposes

- **Social Sharing Features**
  - Share specific statements on social media
  - Generate embeddable widgets for blogs/news sites
  - QR codes for easy statement verification

- **Bookmarking & Following**
  - Users can bookmark specific politicians/organizations
  - Email/push notifications when bookmarked entities post new statements
  - Create custom alerts based on keywords or topics
  - Follow specific categories or tags

### 2.5 Improved Onboarding
**Priority: Medium**

- **Guided Tutorial System**
  - Interactive walkthrough for first-time users
  - MetaMask setup assistance
  - Test mode with fake gas fees for learning

- **Gas Fee Optimization**
  - Batch operations to reduce transaction costs
  - Gas fee estimator before submission
  - Alert users during low gas fee periods
  - Layer 2 integration for cheaper transactions

---

## Phase 3: Verification & Trust Systems 

### 3.1 Decentralized Verifier Network
**Priority: High**

- **Community Verifier System**
  - Allow trusted community members to become verifiers
  - Reputation system for verifiers based on accuracy
  - Stake-based verification (verifiers stake tokens)
  - Slash verifiers who approve fraudulent accounts

- **Automated Verification (AI-Assisted)**
  - AI-powered document analysis for initial screening
  - OCR for ID verification
  - Cross-reference with public databases
  - Human verifiers for final approval

### 3.2 Enhanced Statement Verification
**Priority: Medium**

- **Fact-Checking Integration**
  - Partner with fact-checking organizations
  - Link statements to fact-check articles
  - Community-driven fact-checking votes
  - Display fact-check status alongside statements

- **Source Attribution**
  - Require sources for claims in statements
  - Link to official documents, videos, speeches
  - IPFS storage for source material
  - Timestamp verification for video/audio sources

### 3.3 Reputation & Trust Scores
**Priority: Low**

- **Politician Accountability Score**
  - Track promise fulfillment vs. broken promises
  - Calculate credibility score based on verified statements
  - Public transparency ratings
  - Historical trend analysis

---

## Phase 4: Trust Token & Reputation System 

### 4.1 Trust Token Ecosystem
**Priority: High**

- **Uni-Token Mechanics**
  - Politicians earn tokens for fulfilled promises
  - Token value based on timeliness, difficulty, and public approval
  - Penalties (token burning) for broken promises
  - Semi-fungible tokens: stakeable, spendable, delegable
  - Statement ID linking for promise tracking

- **Token Supply Model** (Decision Required)
  - **Option A - Fixed Supply**: Scarce tokens, competitive ecosystem, clear rankings
  - **Option B - Variable Supply**: Mint on fulfillment, burn on failure, infinite scalability
  - Implement anti-inflation mechanisms and manipulation safeguards

- **Implementation Architecture**
  - **Hybrid On-Chain/Off-Chain Model** (Recommended)
    - Token balances stored in Arkiv DB entities for scalability
    - Merkle root committed to blockchain for verification
    - Smart contracts verify off-chain data integrity
    - Reduces gas fees while maintaining transparency
  - Alternative: Fully on-chain for maximum decentralization

### 4.2 Citizen Participation Layer
**Priority: High**

- **Citizen Upvote System**
  - Link wallet to Statement ID for upvoting
  - Prioritize high-support promises for verification
  - Signal which statements matter to the public
  - Influence token distribution weights

- **Citizen Token (Optional)**
  - Separate citizen token for staking on promises
  - Stake tokens to show conviction strength
  - Prevent spam voting through economic cost
  - Higher stakes = stronger upvote weight
  - Token delegation to politicians/causes

### 4.3 Badge & Achievement System
**Priority: Medium**

- **Dynamic NFT Badges**
  - Earn badges based on trust token thresholds
  - Visual badges for campaign material and social media
  - API integration for verification widgets
  - Evolving NFT design as tokens increase
  - Badge categories:
    - Promise Keeper (90%+ fulfillment)
    - Transparency Champion (most detailed statements)
    - Community Favorite (highest citizen stakes)
    - Long-term Accountability (5+ years tracked)

### 4.4 Reputation Score System
**Priority: High**

- **Non-Transferable Reputation Score**
  - Long-term "credit score" for politicians
  - Formula: Promises Fulfilled / Total Promises
  - Career-long metric (not affected by short-term token fluctuations)
  - Weighted by promise difficulty and impact
  - Public leaderboard and historical tracking

- **Verification Organization Layer**
  - Trusted NGO evaluates promise fulfillment
  - Multi-criteria assessment framework:
    - Timeline adherence
    - Measurable impact achieved
    - Public sentiment alignment
    - Supporting evidence quality
  - Transparent evaluation process with public auditing
  - Appeals process for disputed evaluations

### 4.5 Promise Tracking & Fulfillment
**Priority: High**

- **Statement-to-Promise Linking**
  - Tag statements as "promises" vs. "opinions"
  - Set fulfillment criteria and deadlines
  - Link multiple statements to single promise
  - Track progress updates over time

- **Fulfillment Verification Workflow**
  1. Statement marked as promise with success criteria
  2. Citizens upvote priority promises
  3. Verification org monitors progress
  4. Evidence submitted by politician or public
  5. Org evaluates against criteria
  6. Tokens awarded/burned based on outcome
  7. Reputation score updated

- **Evidence System**
  - Upload supporting documents for fulfilled promises
  - Link to official government records
  - Blockchain timestamps for proof of completion
  - Community-submitted evidence with verification

---

## Phase 5: Advanced Features

### 5.1 Statement Categories & Tagging
**Priority: Medium**

- **Smart Categorization**
  - Category system for organizing statements (healthcare, economy, education, climate, etc.)
  - User-defined custom tags
  - Topic clustering and related statement discovery
  - Filter by policy area in public directory
  - Browse by category view

- **Category Features**
  - Predefined categories (20+ major policy areas)
  - Multi-category support (statement can belong to multiple categories)
  - Category-specific feeds and subscriptions
  - Category statistics and trends
  - Popular tags within each category

### 5.2 Statement Templates
**Priority: Low**

- **Pre-Built Templates**
  - Common commitment templates for standard statements
  - Template placeholders (e.g., "I commit to [ACTION] by [DATE]")
  - Category-specific templates (budget, policy, performance)
  - Examples for each template

- **Template Library**
  - Budget Commitment Template
  - Policy Change Template
  - Performance Metric Template
  - Timeline Promise Template
  - Initiative Launch Template

- **Template Benefits**
  - Consistent formatting across statements
  - Easier to write quality statements
  - Better for parsing and analysis
  - Improved searchability

### 5.3 Statement Updates & Amendments
**Priority: High**

- **Immutable Amendment Chain**
  - Allow politicians to post updates to previous statements
  - Create linked chain of statements showing evolution
  - Original statement remains immutable
  - Clear visual timeline of position changes
  - Amendment types: clarification, update, correction, retraction

- **Amendment Structure**
  - Link to original statement via entity key
  - Amendment type classification
  - Reason for amendment (required)
  - Timestamp for each amendment
  - Full audit trail visible to public

- **Amendment Display**
  ```
  Original: "I will reduce taxes by 50%"
  ↓ Clarification (2024-11-15): "This refers to property taxes only"
  ↓ Update (2024-12-01): "Timeline extended to 2027 due to constraints"
  ```

- **Retraction System**
  - Formal retraction process with mandatory explanation
  - Cannot delete original statement, only mark as retracted
  - Retraction history visible to public
  - Penalty/flag system for excessive retractions

### 5.4 Statement Relationships & References
**Priority: Medium**

- **Relationship Types**
  - Contradicts: Links to conflicting statement
  - Supports: Links to similar/supporting statement
  - Updates: Links to statement being updated
  - References: General reference to related statement
  - Responds to: Direct response to another user's statement

- **Relationship Display**
  - Visual indicators in statement cards
  - "This statement contradicts their earlier statement from 2023"
  - "This statement updates the timeline from Statement #123"
  - Network graph view of related statements
  - Cross-politician comparison view

- **Discovery Features**
  - "See related statements" section
  - "Politician also said..." recommendations
  - Contradiction detection and highlighting
  - Evolution tracking over time

### 5.5 Collaborative Features
**Priority: Low**

- **Joint Statements**
  - Multiple politicians co-sign a single statement
  - All parties must approve before publication
  - Shared accountability for joint commitments

- **Response & Debate System**
  - Politicians can respond to each other's statements
  - Thread-based discussions on policy issues
  - Public can view entire debate history

### 5.6 Media & Document Support
**Priority: Medium**

- **Rich Media Statements**
  - Support for video/audio statements
  - PDF document uploads
  - Image attachments
  - Transcript generation for video/audio

- **Document Verification**
  - Digital signatures for official documents
  - Blockchain-based document timestamping
  - Proof of authenticity for PDFs/images

### 5.7 Statement Comparison Tool
**Priority: Medium**

- **Comparison Features**
  - Side-by-side comparison of similar statements
  - Compare multiple politicians' positions on same topic
  - Highlight differences and similarities
  - Visual charts for comparison metrics

- **Comparison Metrics**
  - Text similarity analysis
  - Promise fulfillment comparison
  - Public support levels
  - Timeline comparisons
  - Voting record correlation

- **Use Cases**
  - "Compare similar statements" button
  - "See how other politicians handled this issue"
  - Election candidate comparison
  - Track promise vs. reality across politicians

### 5.8 Export & Share Functionality
**Priority: Medium**

- **Export Formats**
  - PDF reports with QR codes linking to blockchain
  - Shareable image cards (Twitter/Facebook optimized)
  - JSON for programmatic access
  - CSV for spreadsheet analysis
  - Markdown for documentation

- **Sharing Features**
  - Generate embeddable widgets for blogs
  - Open Graph tags for social media previews
  - Custom share text templates
  - Share via email with statement details
  - QR code generation for physical materials

- **Export Options**
  - Include/exclude metadata
  - Include/exclude verification details
  - Add custom watermark
  - Theme selection (light/dark/print)
  - Batch export multiple statements

---

## Phase 6: Ecosystem & Integration 

### 6.1 API & Developer Tools
**Priority: Medium**

- **Public API**
  - RESTful API for accessing statement data
  - GraphQL endpoint for complex queries
  - Rate limiting and API keys
  - Developer documentation and SDKs
  - Webhook system for real-time updates

- **Webhook System**
  - Real-time notifications for new statements
  - Event-based triggers for integrations
  - Custom webhook configurations
  - Retry logic for failed deliveries
  - Event types: statement_created, verification_updated, etc.

- **SDK Libraries**
  - JavaScript/TypeScript SDK
  - Python SDK
  - Go SDK (future)
  - Code examples and tutorials
  - Integration guides for common use cases

### 6.2 Third-Party Integrations
**Priority: Low**

- **News Media Integration**
  - Embed CivicCommit statements in news articles
  - Verification badges for authentic statements
  - API for journalists to fact-check claims

- **Voting Platform Integration**
  - Link statements to election platforms
  - Show candidate commitments during elections
  - Compare campaign promises post-election

### 6.3 Governance & DAO
**Priority: Low**

- **Decentralized Governance**
  - CivicCommit DAO for platform decisions
  - Token-based voting for feature priorities
  - Community proposals for new features
  - Transparent treasury management

---

## Phase 7: Data Quality & Security 

### 7.1 Advanced Security Features
**Priority: High**

- **Rate Limiting per User**
  - Server-side rate limiting (not just client-side)
  - Redis-based rate limit tracking
  - Per-wallet address limits
  - Configurable limits by role:
    - Submissions per day: 10
    - Verifications per day: 3
    - Queries per minute: 100
  - Return 429 status when exceeded
  - Grace period for legitimate high-volume users

- **Verifier Reputation System**
  - Track verifier performance metrics
  - Reputation score based on:
    - Total verifications completed
    - Acceptance rate
    - Average time to verify
    - Number of disputed decisions
    - Accuracy score (% correct decisions)
  - Display verifier reputation in dashboard
  - Require high-reputation verifiers for sensitive roles
  - Verifier specialties (best at certain role types)
  - Public verifier leaderboard

### 7.2 Data Quality Controls
**Priority: Medium**

- **Duplicate Detection**
  - Check for similar statements before submission
  - Fuzzy text matching algorithm
  - Text similarity scoring
  - Warn users: "A similar statement already exists"
  - Option to proceed or cancel submission
  - Link to similar statements for comparison

- **Statement Quality Score**
  - Automated quality assessment:
    - Clarity: Readability score
    - Specificity: Has measurable goals?
    - Completeness: All required info present?
    - Credibility: Verifiable claims?
    - Spelling/Grammar: Language quality
  - Overall composite score
  - Block submissions below quality threshold
  - Flag low-quality statements for manual review
  - Provide improvement suggestions

- **Content Moderation**
  - Automated spam detection
  - Profanity filtering (configurable)
  - Hate speech detection
  - Malicious content scanning
  - Community reporting system
  - Moderator review queue

### 7.3 Gas Fee Optimization
**Priority: High**

- **Batch Operations**
  - Submit multiple statements in single transaction
  - Batch verification updates
  - Reduces gas by ~70%
  - Configurable batch size

- **Gas Sponsorship Program**
  - Platform pays gas for first-time users
  - User only signs transaction
  - First 3 statements free per user
  - Onboarding incentive

- **Meta-Transactions**
  - Users sign transaction
  - Relayer pays gas fees
  - Gasless experience for users
  - Platform absorbs costs for adoption

- **Layer 2 Integration**
  - Migrate high-frequency operations to L2
  - Maintain L1 for final settlement
  - 90%+ gas fee reduction
  - Faster transaction confirmations

---

## Phase 8: Scalability & Performance 

### 8.1 Layer 2 Migration
**Priority: High**

- **L2 Scaling Solution**
  - Migrate to Optimism/Arbitrum/zkSync for lower fees
  - Maintain Arkiv Rabdi as settlement & database layer
  - Cross-chain bridge for interoperability
  - Reduce gas costs by 90%+

### 8.2 Database Optimization
**Priority: Medium**

- **Indexing & Caching**
  - Implement GraphQL caching layer
  - Full-text search indexing for statements
  - CDN for static content
  - Query optimization for large datasets
  - Redis caching for frequent queries

### 8.3 Global Expansion
**Priority: Low**

- **Multi-Language Support**
  - Internationalization (i18n) for 20+ languages
  - Automatic translation for statements (with disclaimer)
  - Region-specific instances for different countries

- **Multi-Chain Support**
  - Support for Ethereum, Polygon, BSC
  - Cross-chain statement verification
  - Unified user experience across chains

### 8.4 Statement Analytics Dashboard
**Priority: Medium**

- **Personal Analytics**
  - Views per statement
  - Shares and bookmarks
  - Engagement score
  - Verification time metrics
  - Trending status

- **Platform Analytics**
  - Total statements and users
  - Verification rates by role
  - Most active categories
  - Geographic distribution
  - Time-based trends

- **Sentiment Analysis**
  - Track public sentiment on statements
  - Positive/negative/neutral classification
  - Sentiment trends over time
  - Demographic breakdown of sentiment

### 8.5 Advanced Search Features
**Priority: High**

- **Keyword Search**
  - Full-text search across all statements
  - Boolean operators (AND, OR, NOT)
  - Phrase matching with quotes
  - Wildcard support

- **Faceted Search**
  - Filter by multiple criteria simultaneously
  - Real-time result counts per facet
  - Dynamic filter suggestions
  - Save search queries

- **Search Features**
  - Search within specific categories
  - Date range filtering
  - Sort by relevance, date, popularity
  - Search history and saved searches
  - Export search results

---

## Phase 9: Community & Governance

- Multi-sig Root Verifier governance (replacing `NEXT_PUBLIC_AUTHORIZED_VERIFIERS` env list)
- Dispute & appeals workflow for rejected or revoked role credentials
- Automated archival snapshots before Arkiv's 182-day entity TTL cap

---

## Security & Compliance (Ongoing)

### Continuous Improvements
- Regular security audits by third-party firms
- Bug bounty program for vulnerability disclosure
- GDPR/CCPA compliance for user data
- Penetration testing and threat modeling
- Smart contract audits for new features (especially token contracts)
- Incident response plan and disaster recovery
- Token economics auditing and inflation monitoring

---

## Trust Token System: Key Decisions Required

### Critical Design Choices

**1. Token Supply Model**
- [ ] **Fixed Supply** (recommended for early launch)
  - Pros: Scarcity, clear value, easy rankings
  - Cons: Early adopter advantage, limited scalability
- [ ] **Variable Supply** (recommended for growth phase)
  - Pros: Infinite scalability, dynamic ecosystem
  - Cons: Inflation risk, complex economics

**2. Implementation Architecture**
- [ ] **Hybrid Model** (recommended)
  - Off-chain storage coordinated with Arkiv DB entities
  - Periodic Merkle root commitment to blockchain
  - Lower gas fees, higher scalability
- [ ] **Fully On-Chain**
  - Maximum transparency and trustlessness
  - Higher costs, slower performance

**3. Citizen Token Design**
- [ ] Implement separate citizen token for staking
- [ ] Use single unified token for all participants
- [ ] No citizen token (upvotes are free/gas-only)

**4. Verification Organization**
- [ ] Partner with existing NGO (e.g., PolitiFact, FactCheck.org)
- [ ] Build in-house verification team
- [ ] Hybrid: NGO for initial framework, community for ongoing

**5. Token Transferability**
- [ ] Fully transferable (can be traded)
- [ ] Non-transferable (bound to politician)
- [ ] Semi-transferable (limited delegation only)

### Risk Mitigation Strategies

**Inflation Control**
- Hard cap on tokens minted per period
- Difficulty multipliers for promise complexity
- Citizen upvote weight normalization
- Regular economic audits

**Manipulation Prevention**
- Multi-signature verification for high-value tokens
- Time-locked token distributions
- Slash conditions for false claims
- Community dispute resolution process

**Centralization Mitigation**
- Public audit logs for all token distributions
- Multi-sig control for verification organization
- Gradual transition to DAO governance
- Open-source verification criteria

---

## Community & Education (Ongoing)

### Platform Adoption
- Educational content about political accountability
- Workshops for politicians and journalists
- University partnerships for civic engagement
- Social media campaigns for awareness
- Ambassador program in different regions

---

## Metrics & Success Criteria

### Key Performance Indicators (KPIs)
- **User Growth**: 10,000 verified users by end of 2025
- **Statement Volume**: 50,000+ statements on platform
- **Verification Speed**: <24 hour average verification time
- **Platform Uptime**: 99.9% availability
- **Gas Fee Reduction**: 80% reduction through L2 migration
- **Mobile Adoption**: 40% of users on mobile by Q4 2025
- **Query Performance**: <2 second page load times with pagination
- **API Usage**: 1,000+ API requests per day by end of 2026
- **Token Ecosystem** (Phase 4+):
  - 1,000+ politicians with trust tokens
  - 100,000+ citizen upvotes per month
  - 80%+ promise tracking accuracy
  - <5% token inflation rate (if variable supply)

---

## Architecture Improvements Summary

### Critical Improvements (Must Have)
1. **Pagination Implementation** - Prevents browser crashes with large datasets
2. **Blockchain Indexer** - 100x faster queries, enables complex features
3. **Enhanced IPFS Security** - Protects user privacy and sensitive documents
4. **Notification System** - Essential for user engagement and retention
5. **Rate Limiting** - Prevents abuse and ensures platform stability

### High-Impact Features (Should Have)
1. **Statement Amendments** - Allows politicians to clarify without losing accountability
2. **Drafts System** - Improves user experience and reduces abandoned submissions
3. **Comparison Tool** - Key feature for voter decision-making
4. **Statement Categories** - Essential for organization and discovery
5. **Gas Fee Optimization** - Critical for adoption in cost-sensitive markets

### Quality of Life (Nice to Have)
1. **Statement Templates** - Speeds up submission process
2. **Export/Share Features** - Increases platform virality
3. **Relationship Linking** - Enriches data and improves analysis
4. **Analytics Dashboard** - Provides insights for users and platform
5. **Advanced Search** - Improves discoverability of statements

---

## Trust Token System: Example Scenarios

### Scenario 1: Promise Fulfillment
**Statement**: "I will reduce city traffic by 20% within 2 years through new public transit."
- **Timeline**: 2 years
- **Difficulty**: High (infrastructure project)
- **Citizen Upvotes**: 5,000 stakes (high priority)
- **Outcome**: 18% reduction achieved in 22 months
- **Token Award**: 85 tokens (slightly late, high difficulty, strong support)
- **Reputation Impact**: +0.85 to score

### Scenario 2: Broken Promise
**Statement**: "No new taxes in my first term."
- **Timeline**: 4 years
- **Difficulty**: Medium
- **Citizen Upvotes**: 10,000 stakes (very high priority)
- **Outcome**: New property tax introduced in year 2
- **Token Penalty**: -120 tokens burned (high stakes, clear failure)
- **Reputation Impact**: -1.0 to score

### Scenario 3: Partial Fulfillment
**Statement**: "Create 1,000 new jobs in the healthcare sector."
- **Timeline**: 1 year
- **Difficulty**: Medium
- **Citizen Upvotes**: 2,000 stakes
- **Outcome**: 650 jobs created
- **Token Award**: 40 tokens (65% fulfillment, partial credit)
- **Reputation Impact**: +0.65 to score

---
## Get Involved

We welcome community feedback and contributions! 

- **GitHub**: Submit issues and feature requests
- **Discord**: Join our community discussions
- **Twitter**: Follow for updates and announcements
- **Email**: roadmap@civiccommit.io

---

*Last Updated: December 2026*  
*Document Version: 1.0*
