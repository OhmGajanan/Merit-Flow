DELETE FROM users
WHERE upper(employee_number) = 'TEST'
   OR lower(email) = 'support@openhouse.in'
   OR lower(full_name) = 'test';
