import {type Client} from 'discord.js';
import type {Event} from '../events/index.ts';

export function registerEvents(events: Event[], client: Client): void {
  for (const event of [...events]) {
    client[event.once ? "once" : "on"](
      event.name,
      async (...args) => await event.execute(...args),
    );
  }
}
