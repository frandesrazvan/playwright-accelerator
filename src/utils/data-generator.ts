/**
 * Data Generator Utility
 * 
 * Generates realistic test data for:
 * - User information
 * - Products/Items
 * - Addresses
 * - Credit cards (fake)
 * - Random strings/numbers
 */

export class DataGenerator {
  private firstNames = [
    'John', 'Jane', 'Michael', 'Sarah', 'David', 'Emma',
    'Robert', 'Lisa', 'William', 'Mary', 'James', 'Patricia',
  ];

  private lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia',
    'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez',
  ];

  private domains = [
    'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com',
    'protonmail.com', 'icloud.com', 'mail.com', 'aol.com',
  ];

  private streets = [
    'Main St', 'Oak Ave', 'Park Rd', 'Elm St', 'First Ave',
    'Second St', 'Maple Dr', 'Cedar Ln', 'Pine St', 'Washington Blvd',
  ];

  private cities = [
    'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix',
    'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose',
  ];

  private states = [
    'NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'FL', 'OH', 'MI', 'GA',
  ];

  /**
   * Generate random string
   */
  randomString(length: number = 10, charset?: string): string {
    const chars = charset || 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Generate random number
   */
  randomNumber(min: number = 0, max: number = 100): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generate random boolean
   */
  randomBoolean(): boolean {
    return Math.random() < 0.5;
  }

  /**
   * Generate first name
   */
  firstName(): string {
    return this.firstNames[Math.floor(Math.random() * this.firstNames.length)];
  }

  /**
   * Generate last name
   */
  lastName(): string {
    return this.lastNames[Math.floor(Math.random() * this.lastNames.length)];
  }

  /**
   * Generate full name
   */
  fullName(): string {
    return `${this.firstName()} ${this.lastName()}`;
  }

  /**
   * Generate email
   */
  email(customDomain?: string): string {
    const firstName = this.firstName().toLowerCase();
    const lastName = this.lastName().toLowerCase();
    const domain = customDomain || this.domains[Math.floor(Math.random() * this.domains.length)];
    const random = this.randomNumber(1, 999);
    
    const formats = [
      `${firstName}.${lastName}@${domain}`,
      `${firstName}${lastName}@${domain}`,
      `${firstName}.${lastName}${random}@${domain}`,
      `${firstName}${random}@${domain}`,
      `${lastName}.${firstName}@${domain}`,
    ];

    return formats[Math.floor(Math.random() * formats.length)];
  }

  /**
   * Generate unique email
   */
  uniqueEmail(): string {
    const timestamp = Date.now();
    const random = this.randomString(4);
    return `test.${timestamp}.${random}@example.com`;
  }

  /**
   * Generate phone number
   */
  phone(): string {
    const areaCode = this.randomNumber(200, 999);
    const prefix = this.randomNumber(200, 999);
    const lineNumber = this.randomNumber(1000, 9999);
    return `(${areaCode}) ${prefix}-${lineNumber}`;
  }

  /**
   * Generate password
   */
  password(length: number = 12, includeSpecial: boolean = true): string {
    let charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    if (includeSpecial) {
      charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    }

    // Ensure at least one of each required character type
    let password = '';
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]; // Uppercase
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; // Lowercase
    password += '0123456789'[Math.floor(Math.random() * 10)]; // Number
    
    if (includeSpecial) {
      password += '!@#$%^&*'[Math.floor(Math.random() * 8)]; // Special
    }

    // Fill the rest
    for (let i = password.length; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    // Shuffle the password
    return password.split('').sort(() => 0.5 - Math.random()).join('');
  }

  /**
   * Generate address
   */
  address(): {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  } {
    return {
      street: `${this.randomNumber(1, 9999)} ${this.streets[Math.floor(Math.random() * this.streets.length)]}`,
      city: this.cities[Math.floor(Math.random() * this.cities.length)],
      state: this.states[Math.floor(Math.random() * this.states.length)],
      zip: this.randomNumber(10000, 99999).toString(),
      country: 'USA',
    };
  }

  /**
   * Generate credit card (fake - for testing only)
   */
  creditCard(): {
    number: string;
    cvv: string;
    expMonth: string;
    expYear: string;
    type: string;
  } {
    // Generate test credit card number (starts with 4 for Visa)
    const cardNumber = '4' + this.randomString(15, '0123456789');
    
    return {
      number: cardNumber,
      cvv: this.randomNumber(100, 999).toString(),
      expMonth: this.randomNumber(1, 12).toString().padStart(2, '0'),
      expYear: (new Date().getFullYear() + this.randomNumber(1, 5)).toString(),
      type: 'Visa',
    };
  }

  /**
   * Generate date
   */
  date(startDate?: Date, endDate?: Date): Date {
    const start = startDate || new Date(2020, 0, 1);
    const end = endDate || new Date();
    return new Date(
      start.getTime() + Math.random() * (end.getTime() - start.getTime())
    );
  }

  /**
   * Generate past date
   */
  pastDate(daysAgo: number = 30): Date {
    const date = new Date();
    date.setDate(date.getDate() - this.randomNumber(1, daysAgo));
    return date;
  }

  /**
   * Generate future date
   */
  futureDate(daysAhead: number = 30): Date {
    const date = new Date();
    date.setDate(date.getDate() + this.randomNumber(1, daysAhead));
    return date;
  }

  /**
   * Generate UUID
   */
  uuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Generate lorem ipsum text
   */
  lorem(wordCount: number = 10): string {
    const words = [
      'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur',
      'adipiscing', 'elit', 'sed', 'do', 'eiusmod', 'tempor',
      'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna',
      'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis',
    ];

    const result: string[] = [];
    for (let i = 0; i < wordCount; i++) {
      result.push(words[Math.floor(Math.random() * words.length)]);
    }

    return result.join(' ');
  }

  /**
   * Generate product data
   */
  product(): {
    name: string;
    description: string;
    price: number;
    sku: string;
    category: string;
    inStock: boolean;
  } {
    const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports'];
    const adjectives = ['Premium', 'Deluxe', 'Essential', 'Professional', 'Ultra'];
    const products = ['Widget', 'Gadget', 'Device', 'Tool', 'Accessory'];

    return {
      name: `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${products[Math.floor(Math.random() * products.length)]}`,
      description: this.lorem(20),
      price: this.randomNumber(10, 1000),
      sku: `SKU-${this.randomString(8).toUpperCase()}`,
      category: categories[Math.floor(Math.random() * categories.length)],
      inStock: this.randomBoolean(),
    };
  }
}