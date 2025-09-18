import fs from 'fs';
import path from 'path';

export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

class Logger {
  private logDir: string;

  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private writeLog(level: LogLevel, message: string, metadata?: any): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      metadata: metadata || {}
    };

    const logString = JSON.stringify(logEntry) + '\n';

    // Write to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[${timestamp}] ${level}: ${message}`, metadata || '');
    }

    // Write to file
    const fileName = `app-${new Date().toISOString().split('T')[0]}.log`;
    const filePath = path.join(this.logDir, fileName);
    fs.appendFileSync(filePath, logString);
  }

  error(message: string, metadata?: any): void {
    this.writeLog(LogLevel.ERROR, message, metadata);
  }

  warn(message: string, metadata?: any): void {
    this.writeLog(LogLevel.WARN, message, metadata);
  }

  info(message: string, metadata?: any): void {
    this.writeLog(LogLevel.INFO, message, metadata);
  }

  debug(message: string, metadata?: any): void {
    if (process.env.NODE_ENV === 'development') {
      this.writeLog(LogLevel.DEBUG, message, metadata);
    }
  }

  // Security-specific logging
  securityEvent(event: string, details: any): void {
    this.error(`SECURITY EVENT: ${event}`, {
      ...details,
      timestamp: new Date().toISOString(),
      severity: 'HIGH'
    });
  }
}

export default new Logger();
