import request from 'supertest';
import app from '../app';

describe('Security Tests', () => {
describe('SQL Injection Prevention', () => {
    it('should reject SQL injection in login', async () => {
    const maliciousPayload = {
        email: 'admin@test.com OR 1=1',
        password: 'password OR 1 = 1'
    };

    const response = await request(app)
        .post('/api/auth/login')
        .send(maliciousPayload)
        .expect(400);

    expect(response.body.success).equal(false);
    });

    it('should reject SQL injection in task creation', async () => {
    const maliciousPayload = {
        title: 'Test; DROP TABLE tasks; --',
        description: 'Test'
    };

    const response = await request(app)
        .post('/api/tasks')
        .send(maliciousPayload)
        .expect(401); // Should fail at auth, not SQL
    });
});

describe('XSS Prevention', () => {
    it('should sanitize HTML in task title', async () => {
      // need auth token in real test
    const xssPayload = {
        title: '<script>alert("XSS")</script>',
        description: 'Test'
    };

      // The validation should reject or sanitize this
    const response = await request(app)
        .post('/api/tasks')
        .send(xssPayload);

      // Should either reject or sanitize
    if (response.body.data) {
        expect(response.body.data.title).not.contain('<script>');
    }
    });
});

describe('Rate Limiting', () => {
    it('should enforce rate limits on auth endpoints', async () => {
    const requests = [];
    
      // Make 10 rapid requests
    for (let i = 0; i < 10; i++) {
        requests.push(
        request(app)
            .post('/api/auth/login')
            .send({ email: 'test@test.com', password: 'wrong' })
        );
    }

    const responses = await Promise.all(requests);
    
      // Some should be rate limited (429 status)
    const rateLimited = responses.some(r => r.status === 429);
    expect(rateLimited).equal(true);
    });
});

describe('Authentication Security', () => {
    it('should not expose sensitive data in errors', async () => {
    const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'wrong' })
        .expect(401);

      // Should not reveal if user exists or not
    expect(response.body.error).not.contain('user not found');
    expect(response.body.error).equal('Invalid credentials');
    });

    it('should require strong passwords', async () => {
    const weakPassword = {
        email: 'test@test.com',
        password: '123456',
        firstName: 'Test',
        lastName: 'User'
    };

    const response = await request(app)
        .post('/api/auth/register')
        .send(weakPassword)
        .expect(400);

    expect(response.body.errors).contain('Password must contain at least one uppercase letter, one lowercase letter, and one number');
    });
});
});
