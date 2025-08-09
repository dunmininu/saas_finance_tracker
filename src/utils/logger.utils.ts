import pino from 'pino';
import { config } from '@/config/environment';

// Create logger instance
export const logger = pino({
  level: config.LOG_LEVEL,
  transport: config.LOG_FORMAT === 'pretty' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  } : undefined,
  base: {
    env: config.NODE_ENV,
    pid: process.pid,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label: string) => {
      return { level: label };
    },
  },
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    err: pino.stdSerializers.err,
  },
} as any);

// Request logger middleware helper
export const createRequestLogger = (req: any, res: any, next: any) => {
  req.log = logger.child({
    requestId: req.id,
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
  });
  next();
};

// Error logger helper
export const logError = (error: Error, context?: Record<string, any>) => {
  logger.error({
    error: {
      message: error.message,
      stack: error.stack,
      name: error.name,
    },
    context,
  });
};

// Performance logger helper
export const logPerformance = (operation: string, duration: number, metadata?: Record<string, any>) => {
  logger.info({
    operation,
    duration,
    metadata,
  });
};

// Security event logger
export const logSecurityEvent = (event: string, details: Record<string, any>) => {
  logger.warn({
    securityEvent: event,
    details,
  });
};
