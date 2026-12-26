(() => {
  const cfg = window.LANDRECOVER || {};
  const abierto = Boolean(cfg.destino && cfg.responsable && cfg.correo);
  const $ = id => document.getElementById(id);
  const form = $('formulario'), correo = $('correo'), boton = $('enviar'), error = $('error');

  $('aviso').hidden = abierto;

  function avisar(texto) {
    error.textContent = texto;
    error.hidden = !texto;
  }
  function invalidar(texto) {
    avisar(texto);
    if (texto) {
      correo.setAttribute('aria-invalid', 'true');
      correo.setAttribute('aria-describedby', 'error');
      correo.focus();
    } else {
      correo.removeAttribute('aria-invalid');
      correo.removeAttribute('aria-describedby');
    }
  }
  function terminar(texto) {
    form.hidden = true;
    $('gracias').textContent = texto;
    $('gracias').hidden = false;
    $('gracias').focus();
  }

  correo.addEventListener('input', () => invalidar(''));

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const valor = correo.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) return invalidar('Escribe un correo válido, como ana@ejemplo.com.');
    invalidar('');
    if (!abierto) return terminar('Prueba completada. Tu correo no se ha guardado, porque la página aún está en pruebas.');

    boton.disabled = true;
    boton.textContent = 'Enviando…';
    try {
      // Los mismos campos que el formulario HTML de Brevo. Sin cabeceras propias,
      // para que el navegador no haga la petición previa de CORS.
      const r = await fetch(`${cfg.destino}?isAjax=1`, {
        method: 'POST',
        body: new URLSearchParams({ EMAIL: valor, email_address_check: $('web').value, locale: 'es', html_type: 'simple' }),
        signal: AbortSignal.timeout(30000)
      });
      const respuesta = await r.json();
      if (!r.ok || !respuesta.success) throw new Error('rechazado');
      terminar('¡Gracias! Te escribiré cuando haya novedades.');
    } catch {
      avisar('No se ha podido confirmar el envío. Comprueba la conexión y vuelve a intentarlo.');
    } finally {
      boton.disabled = false;
      boton.textContent = 'Apuntarme';
    }
  });
})();
