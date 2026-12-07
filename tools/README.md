# Herramientas

- `integracion/`: scripts de un solo uso con los que se generaron `backend/database/data/creatures.data.js` e `items.data.js` a partir de los paquetes originales. Usan las rutas de la copia de seguridad (`/tmp/nexus_backup/...`). Para volver a ejecutarlos, cambia la constante `B` por la ruta donde descomprimas los paquetes originales.
- `originales/`: las herramientas de los paquetes Nexus_Creatures, Nexus_Inventory y Nexus-master (Mapas), sin cambios. Sirven para generar sprites, iconos y mapas, y para las pruebas propias de cada paquete. Sus rutas apuntan a la estructura de cada paquete original, no a este proyecto.
