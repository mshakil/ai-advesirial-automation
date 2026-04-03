import * as fs from 'fs';
import * as yaml from 'yaml';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

export function loadConfig(configPath: string): any {
  const fullPath = path.resolve(configPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Config file not found at ${fullPath}`);
  }
  const file = fs.readFileSync(fullPath, 'utf8');
  return yaml.parse(file);
}
