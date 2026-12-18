# BerMor - Alquiler de herramientas
Sitio web responsive con cat�logo documentado a partir de Instagram de BerMor, filtros, cotizaci�n por WhatsApp y panel de administraci�n.
## Inicio local
Ejecutar node server.mjs (Node 22). URL http://localhost:3000. Panel /admin. Contrase�a de prueba local: local-demo-only. Los cambios se guardan en .local-catalog.json, que nunca se publica.
## Vercel
Importar este repositorio como proyecto web sin framework. El API serverless requiere ADMIN_PASSWORD y SESSION_SECRET (secretos diferentes, de al menos 24 caracteres). Para guardar cambios de forma persistente, conectar una base Upstash Redis y configurar UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN (o KV_REST_API_URL y KV_REST_API_TOKEN). No incluir secretos en c�digo.
El sitio p�blico sigue mostrando el cat�logo base si no se configura almacenamiento; el panel muestra aviso y no permite modificar datos hasta vincularlo.
## Cat�logo y fotos
Los tipos de herramientas se verificaron en historias destacadas y publicaciones de https://www.instagram.com/_bermor_/ . Las fotos de referencia pertenecen a las publicaciones de BerMor. Las tarifas no est�n publicadas: consultar con el comercio. Cada entrada parte como habilitada y con estado Consultar, no como stock comprobado. El due�o puede deshabilitar, habilitar, cambiar a Disponible, editar datos, agregar y eliminar herramientas. Las solicitudes son consultas por WhatsApp, no reservas confirmadas autom�ticamente.

