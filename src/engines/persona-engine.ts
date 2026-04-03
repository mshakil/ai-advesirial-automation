import { Persona } from '../models/types';
import { logger } from '../observability/logger';

export class PersonaEngine {
  getPersona(type: string): Persona {
    logger.info(`[PersonaEngine] Generating persona: ${type}`);
    switch (type.toLowerCase()) {
      case 'chaos':
        return {
          name: 'Chaos Monkey',
          error_probability: 0.8,
          navigation_style: 'erratic',
          retry_logic: 0
        };
      case 'explorer':
        return {
          name: 'Curious User',
          error_probability: 0.3,
          navigation_style: 'exploratory',
          retry_logic: 1
        };
      case 'standard':
      default:
        return {
          name: 'Standard User',
          error_probability: 0.05,
          navigation_style: 'direct',
          retry_logic: 3
        };
    }
  }

  applyPersonaLogic(persona: Persona, action: Function): any {
    // If erratic, perform erratic things before action.
    if (persona.error_probability > Math.random()) {
      logger.warn(`[PersonaEngine] Persona ${persona.name} made an error/mistake logic.`);
      // Mock making an error
    }
    
    // Simulate action with retry logic
    let attempts = 0;
    while (attempts <= persona.retry_logic) {
      try {
        return action();
      } catch (e) {
        attempts++;
        if (attempts > persona.retry_logic) {
          throw e;
        }
        logger.warn(`[PersonaEngine] Persona ${persona.name} retrying (${attempts}/${persona.retry_logic})`);
      }
    }
  }
}
