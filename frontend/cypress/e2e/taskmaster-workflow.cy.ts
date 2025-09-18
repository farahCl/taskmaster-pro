describe('TaskMaster Pro E2E Workflow', () => {
const testUser = {
    email: `test${Date.now()}@example.com`,
    password: 'Test123!@#',
    firstName: 'E2E',
    lastName: 'Test'
};

before(() => {
    // Clear any existing session
    cy.clearLocalStorage();
    cy.clearCookies();
});

it('should complete full user workflow', () => {
    // Visit home page
    cy.visit('http://localhost:3000');

    // Register new user
    cy.contains('Sign Up').click();
    cy.get('input[name="firstName"]').type(testUser.firstName);
    cy.get('input[name="lastName"]').type(testUser.lastName);
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('input[name="confirmPassword"]').type(testUser.password);
    cy.get('button[type="submit"]').contains('Create Account').click();

    // Should redirect to dashboard
    cy.url().should('include', '/dashboard');
    cy.contains('Welcome').should('be.visible');

    // Create a new task
    cy.contains('Create Task').click();
    cy.get('input[name="title"]').type('E2E Test Task');
    cy.get('textarea[name="description"]').type('This is an automated test task');
    cy.get('select[name="priority"]').select('HIGH');
    cy.get('button[type="submit"]').contains('Create').click();

    // Verify task appears in list
    cy.contains('E2E Test Task').should('be.visible');
    cy.contains('HIGH').should('be.visible');

    // Update task status
    cy.contains('E2E Test Task').parent().find('button[aria-label="Edit"]').click();
    cy.get('select[name="status"]').select('IN_PROGRESS');
    cy.get('button[type="submit"]').contains('Update').click();

    // Verify status change
    cy.contains('IN_PROGRESS').should('be.visible');

    // View statistics
    cy.contains('Stats').click();
    cy.contains('Total Tasks').should('be.visible');
    cy.contains('1').should('be.visible');

    // Logout
    cy.contains('Logout').click();
    cy.url().should('include', '/login');
});

it('should handle task filtering', () => {
    // Login
    cy.visit('http://localhost:3000/login');
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();

    // Should be on dashboard
    cy.url().should('include', '/dashboard');

    // Test filtering
    cy.contains('Filter').click();
    cy.contains('TODO').click();
    cy.contains('IN_PROGRESS').click();
    
    // Verify filtered results
    cy.get('[data-testid="task-card"]').should('exist');
});

it('should display responsive design', () => {
    // Test mobile view
    cy.viewport(375, 667); // iPhone SE dimensions
    cy.visit('http://localhost:3000/login');
    // Mobile menu or hamburger should be visible on small screens
    
    // Test tablet view
    cy.viewport(768, 1024); // iPad dimensions
    cy.reload();
    
    // Test desktop view
    cy.viewport(1920, 1080);
    cy.reload();
});
});