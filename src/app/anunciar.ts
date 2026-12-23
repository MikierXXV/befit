/**
 * Los avisos para lector de pantalla, por UNA región viva que no se repinta nunca.
 *
 * Un `role="status"` que nace ya con su texto dentro —que es lo que pasa al escribirlo en un
 * `innerHTML`— muchos lectores no lo anuncian: lo que se anuncia es el CAMBIO de una región que ya
 * estaba. Aquí solo cambia el texto.
 */

const zona = document.createElement('p');
zona.className = 'oculto';
zona.setAttribute('role', 'status');
document.body.append(zona);

let pendiente = 0;

export function anunciar(texto: string): void {
  clearTimeout(pendiente);
  // Vaciar primero: el mismo aviso dos veces seguidas tiene que sonar dos veces.
  zona.textContent = '';
  if (texto) pendiente = window.setTimeout(() => { zona.textContent = texto; }, 100);
}
