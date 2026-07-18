### **Entities**

#### **AuditLog**
- **Attributes:**
  `+id: String`, `+action: String`, `+entityType: String`, `+entityId: String`, `+timestamp: Date`, `+details: String`
- **Operations:** *None*

---

#### **AccessPermission**
- **Attributes:**
  `+id: String`, `+accessType: String`, `+grantedAt: Date`, `+expiresAt: Date`, `+status: AccessStatus`
- **Operations:**
  `+renew()`, `+revoke()`

---
#### **User**
- **Attributes:**
  `+id: String`, `+CIN: String`, `+username: String`, `+email: String`, `+fullName: String`, `+department: String`, `+jobTitle: String`, `+role: Role`, `+isActive: Boolean`, `+lastLoginAt: Date`
- **Operations:**
  `+findChecks()`

---
#### **Article**
- **Attributes:**
  `+id: String`, `+title: String`, `+content: String`, `+tags: String`, `+isPublished: Boolean`, `+createdAt: Date`, `+updatedAt: Date`
- **Operations:**
  `+publish()`, `+unpublish()`

---
#### **Category**
- **Attributes:**
  `+id: String`, `+name: String`, `+description: String`
- **Operations:** *None*

---
#### **Notification**
- **Attributes:**
  `+id: String`, `+type: NotificationType`, `+isRead: Boolean`, `+title: String`, `+message: String`, `+createdAt: Date`
- **Operations:**
  `+markAsRead()`, `+send()`

---
#### **Workstation**
- **Attributes:**
  `+id: String`, `+hostname: String`, `+status: WorkstationStatus`, `+lastVerifiedAt: Date`
- **Operations:**
  `+getCheckResults()`

---
#### **ChecklistTemplate**
- **Attributes:**
  `+id: String`, `+name: String`, `+targetRole: Role`, `+description: String`
- **Operations:**
  `+getItems()`

---
#### **ChecklistItem**
- **Attributes:**
  `+id: String`, `+name: String`, `+description: String`, `+isAutoVerifiable: Boolean`, `+order: Integer`
- **Operations:** *None*

---
#### **WorkstationCheck**
- **Attributes:**
  `+id: String`, `+passed: Boolean`, `+verifiedAt: Date`, `+details: String`
- **Operations:** *None*

---
#### **Request**
- **Attributes:**
  `+id: String`, `+title: String`, `+description: String`, `+status: RequestStatus`,`+assignedTo: User`, `+createdAt: Date`, `+updatedAt: Date`
- **Operations:**
  `+submit()`, `+cancel()`, `+updateStatus()`

---
#### **RequestType**
- **Attributes:**
  `+id: String`, `+name: String`, `+formTemplate: JSON`, `+description: String`, `+requiredApproval: Boolean`
- **Operations:**
  `+getFormFields()`

---
#### **Approval**
- **Attributes:**
  `+id: String`, `+status: ApprovalStatus`, `+comment: String`, `+decidedAt: Date`
- **Operations:**
  `+approve()`, `+reject()`

---

---

### **Enumerations**

| Name | Values |
|------|--------|
| **Role** | `EMPLOYEE`, `MANAGER`, `IT_ADMINISTRATOR` |
| **AccessStatus** | `ACTIVE`, `EXPIRING_SOON`, `EXPIRED`, `REVOKED` |
| **NotificationType** | `REQUEST_STATUS_CHANGED`, `APPROVAL_REQUIRED`, `ACCESS_EXPIRING`, `ACCESS_EXPIRED`, `VERIFICATION_ISSUE` |
| **WorkstationStatus** | `PENDING`, `VERIFIED`, `FAILED` |
| **RequestStatus** | `DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED`, `IN_PROGRESS`, `COMPLETED`, `EXPIRED` |
| **ApprovalStatus** | `PENDING`, `APPROVED`, `REJECTED` |

---

---

### **Associations Table**

| **Class A** | **Association** | **Multiplicity** | **Class B** |
|-------------|----------------|------------------|-------------|
| User | **manages** | 1 → 0..* | User |
| User | **holds** | 1 → 0..* | AccessPermission |
| User | **performs** | 1 → 0..* | AuditLog |
| User | **submits** | 1 → 0..* | Request |
| User | **receives** | 1 → 0..* | Notification |
| User | **owns** | 1 → 0..* | Workstation |
| User | **decides** | 1 → 0..* | Approval |
| Article | **belongs to** | 0..* → 1 | Category |
| User | **authors** | 1 → 0..* | Article |
| Request | **has type** | 0..* → 1 | RequestType |
| Request | **requires** | 1 → 1..* | Approval |
| Workstation | **contains** | 1 → 0..* | WorkstationCheck |
| ChecklistTemplate | **defines** | 1 → 1..* | ChecklistItem |
| WorkstationCheck | **verifies** | 0..* → 1 | ChecklistItem |
| Request | **results in** | 1 → 0..1 | AccessPermission |

---

---

### **AI-assistant**

#### **Conversation**
- **Attributes:**
  `+id: String`, `+userId: String`, `+startedAt: Date`, `+lastMessageAt: Date`
- **Operations:**
  `+addMessage()`, `+getHistory()`

---
#### **Message**
- **Attributes:**
  `+id: String`, `+content: String`, `+role: MessageRole`, `+timestamp: Date`
- **Operations:**
  `+getContent()`

---
#### **KnowledgeBase**
- **Attributes:**
  `+id: String`, `+source: String`, `+content: String`, `+embedding: Vector`
- **Operations:**
  `+search()`, `+getRelevantContext()`

---
---
### **Enumeration**
- **MessageRole**
  *Values:* `USER`, `ASSISTANT`, `SYSTEM`

---

---
### **Associations Table**

| **Class A** | **Association** | **Multiplicity** | **Class B** |
|-------------|----------------|------------------|-------------|
| Conversation | **contains** | 1 → 0..* | Message |