# Contributing to RAG Chatbot Builder

First off, thank you for considering contributing to RAG Chatbot Builder! 🎉

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Setup](#development-setup)
- [Coding Guidelines](#coding-guidelines)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)

## Code of Conduct

This project adheres to the Contributor Covenant [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How Can I Contribute?

### 🐛 Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates. When creating a bug report, include:

- **Clear title and description**
- **Steps to reproduce** the issue
- **Expected behavior** vs **actual behavior**
- **Screenshots** if applicable
- **Environment details** (OS, Node.js version, browser)
- **Error messages or logs**

**Example:**
```
Title: Document upload fails for PDFs > 50MB

Description:
When uploading PDF files larger than 50MB, the upload progress 
shows 100% but the document status remains "uploading" indefinitely.

Steps to Reproduce:
1. Navigate to Documents page
2. Click "Upload Document"
3. Select a PDF file > 50MB
4. Wait for upload to complete

Expected: Document status changes to "processing"
Actual: Status remains "uploading" after 5+ minutes

Environment:
- OS: Windows 11
- Node.js: 20.10.0
- Browser: Chrome 120
- Error: TimeoutError in backend logs
```

### 💡 Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion:

- **Use a clear and descriptive title**
- **Provide a step-by-step description** of the suggested enhancement
- **Explain why this enhancement would be useful**
- **List alternatives you've considered**
- **Include mockups or examples** if applicable

### 📝 Code Contributions

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Make your changes**
4. **Write tests** for your changes
5. **Ensure all tests pass** (`pnpm test`)
6. **Commit your changes** (see commit guidelines below)
7. **Push to your fork** (`git push origin feature/amazing-feature`)
8. **Open a Pull Request**

## Development Setup

### Prerequisites

- Node.js 20+
- pnpm 9+
- Docker Desktop
- Azure subscription (for cloud services)

### Local Setup

```bash
# 1. Fork and clone
git clone https://github.com/YOUR_USERNAME/rag-chatbot-builder.git
cd rag-chatbot-builder

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# 4. Start infrastructure
docker-compose up -d

# 5. Run development servers
pnpm dev

# 6. Run tests
pnpm test
```

### Project Structure

```
Document_bot/
├── apps/
│   ├── web/          # Frontend (Next.js)
│   └── api/          # Backend (Express)
├── packages/
│   └── types/        # Shared types
├── azure/            # Infrastructure
├── docs/             # Documentation
└── .github/          # CI/CD workflows
```

## Coding Guidelines

### TypeScript

- **Use TypeScript** for all new code
- **Define types explicitly** - avoid `any`
- **Use interfaces** for object shapes
- **Use enums** for constants

```typescript
// ✅ Good
interface DocumentMetadata {
  fileName: string;
  uploadedAt: Date;
  status: DocumentStatus;
}

enum DocumentStatus {
  UPLOADING = 'uploading',
  READY = 'ready',
  FAILED = 'failed'
}

// ❌ Avoid
const metadata: any = { ... };
const STATUS = 'uploading'; // Use enum instead
```

### React Components

- **Use functional components** with hooks
- **Extract reusable logic** into custom hooks
- **Keep components focused** - single responsibility
- **Use TypeScript interfaces** for props

```typescript
// ✅ Good
interface ChatMessageProps {
  message: ChatMessage;
  onFeedback: (rating: 'positive' | 'negative') => void;
}

export function ChatMessage({ message, onFeedback }: ChatMessageProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  // ...
}
```

### Backend (Express)

- **Use async/await** instead of callbacks
- **Handle errors properly** - use error middleware
- **Validate input** with Zod or similar
- **Use dependency injection** for services

```typescript
// ✅ Good
export async function uploadDocument(req: Request, res: Response, next: NextFunction) {
  try {
    const { companyId } = req.params;
    const file = req.file;
    
    if (!file) {
      throw new BadRequestError('No file provided');
    }
    
    const document = await documentService.processDocument(companyId, file);
    res.status(201).json({ document });
  } catch (error) {
    next(error);
  }
}
```

### Testing

- **Write tests** for new features
- **Test edge cases** and error conditions
- **Use descriptive test names**
- **Mock external services** (Azure, MongoDB)

```typescript
describe('RAG Pipeline', () => {
  describe('executeRAGQuery', () => {
    it('should return answer with sources for valid query', async () => {
      const result = await ragPipeline.executeRAGQuery(
        'test-company-id',
        'What is our refund policy?'
      );
      
      expect(result.answer).toBeDefined();
      expect(result.sources).toHaveLength(3);
      expect(result.tokensUsed).toBeGreaterThan(0);
    });
    
    it('should throw error when no documents found', async () => {
      await expect(
        ragPipeline.executeRAGQuery('empty-company', 'test query')
      ).rejects.toThrow('No documents found');
    });
  });
});
```

### Code Style

We use Prettier and ESLint for code formatting:

```bash
# Format code
pnpm format

# Lint code
pnpm lint

# Fix lint issues
pnpm lint:fix
```

**Key Rules:**
- 2 spaces for indentation
- Single quotes for strings
- Semicolons required
- Max line length: 100 characters
- Trailing commas in objects/arrays

## Commit Guidelines

We follow [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Maintenance tasks (dependencies, configs)
- `ci`: CI/CD changes

### Examples

```bash
# Feature
git commit -m "feat(chat): add real-time streaming support"

# Bug fix
git commit -m "fix(upload): handle large files correctly"

# Documentation
git commit -m "docs(api): update authentication guide"

# Multiple paragraphs
git commit -m "feat(rag): implement hybrid search

- Added vector search with Azure AI Search
- Added keyword search fallback
- Implemented result fusion algorithm

Closes #123"
```

## Pull Request Process

### Before Submitting

- [ ] Code follows style guidelines
- [ ] All tests pass locally
- [ ] New tests added for new features
- [ ] Documentation updated
- [ ] No merge conflicts
- [ ] Commits follow commit guidelines

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix (non-breaking change)
- [ ] New feature (non-breaking change)
- [ ] Breaking change (fix or feature that would cause existing functionality to change)
- [ ] Documentation update

## How Has This Been Tested?
Describe the tests you ran

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] My code follows the code style of this project
- [ ] I have updated the documentation accordingly
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] All new and existing tests passed
```

### Review Process

1. **Automated checks** must pass (CI, linting, tests)
2. **At least one maintainer** must approve
3. **All review comments** must be addressed
4. **Documentation** must be updated
5. **Squash and merge** or **rebase** before merging

## Architecture Decisions

For significant changes, open an **Architecture Decision Record (ADR)**:

```markdown
# ADR-001: Use Azure AI Search for Vector Database

## Status
Proposed

## Context
We need a vector database for semantic search in our RAG pipeline.

## Decision
We will use Azure AI Search instead of Pinecone or Weaviate.

## Consequences
**Pros:**
- Native Azure integration
- Hybrid search (vector + keyword)
- Managed service

**Cons:**
- Vendor lock-in
- Higher cost than self-hosted solutions
```

## Areas for Contribution

### High Priority

- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Voice chat integration
- [ ] Embed SDK (JavaScript widget)

### Medium Priority

- [ ] A/B testing for prompts
- [ ] Scheduled re-indexing
- [ ] Cost optimization dashboard
- [ ] Advanced RBAC
- [ ] Audit logs UI

### Good First Issues

Look for issues labeled `good-first-issue` or `help-wanted`

## Getting Help

- 💬 **GitHub Discussions**: Ask questions
- 🐛 **GitHub Issues**: Report bugs
- 📧 **Email**: support@ragchatbot.com
- 📖 **Docs**: Check [documentation](docs/)

## Recognition

Contributors are recognized in:
- README.md Contributors section
- Release notes
- Monthly contributor highlights

---

**Thank you for contributing!** 🎉

Every contribution, no matter how small, makes a difference.
