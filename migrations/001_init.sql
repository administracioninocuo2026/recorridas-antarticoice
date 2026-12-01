-- Esquema de recorridas. Aditivo: altas de tablas, índices y datos de la planta.
create table if not exists sectores (
  id serial primary key,
  nombre text not null,
  detalle text not null default '',
  orden integer not null default 0,
  activo boolean not null default true
);

create unique index if not exists sectores_nombre_lower_idx on sectores (lower(nombre));

create table if not exists items_control (
  id serial primary key,
  sector_id integer not null references sectores (id),
  texto text not null,
  orden integer not null default 0
);

create table if not exists visitas (
  id serial primary key,
  codigo text not null unique,
  fecha date not null,
  hora text not null default '',
  auditor text not null,
  responsable_planta text not null default '',
  resumen text not null default '',
  observaciones_generales text not null default '',
  agua_fq text not null default '',
  agua_micro text not null default '',
  nota_plagas text not null default '',
  nota_carnets text not null default '',
  nota_documentacion text not null default '',
  nota_temperatura text not null default '',
  nota_registros text not null default '',
  nota_frutas text not null default '',
  estado text not null default 'en_curso',
  cierre_auditor text not null default '',
  firma_auditor text,
  cierre_planta text not null default '',
  firma_planta text,
  cerrado_en timestamptz,
  created_at timestamptz not null default now(),
  constraint visitas_estado_chk check (estado in ('en_curso', 'cerrada')),
  constraint visitas_agua_fq_chk check (agua_fq in ('', 'vigente', 'por_vencer', 'vencido', 'no_visto')),
  constraint visitas_agua_micro_chk check (agua_micro in ('', 'vigente', 'por_vencer', 'vencido', 'no_visto'))
);

create table if not exists visita_sectores (
  visita_id integer not null references visitas (id) on delete cascade,
  sector_id integer not null references sectores (id),
  primary key (visita_id, sector_id)
);

create table if not exists conformidades (
  id serial primary key,
  visita_id integer not null references visitas (id) on delete cascade,
  sector text not null,
  descripcion text not null,
  item_control_id integer references items_control (id) on delete set null
);

create table if not exists no_conformidades (
  id serial primary key,
  visita_id integer not null references visitas (id) on delete cascade,
  sector text not null,
  observacion text not null,
  severidad text not null,
  foto_data text,
  foto_nombre text,
  responsable text not null default '',
  plazo date,
  estado text not null default 'abierto',
  item_control_id integer references items_control (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nc_severidad_chk check (severidad in ('observacion', 'menor', 'mayor', 'critica')),
  constraint nc_estado_chk check (estado in ('abierto', 'en_curso', 'cerrado'))
);

create index if not exists no_conformidades_estado_idx on no_conformidades (estado);
create index if not exists no_conformidades_visita_idx on no_conformidades (visita_id);
create index if not exists conformidades_visita_idx on conformidades (visita_id);

insert into sectores (nombre, detalle, orden) select 'Ingreso y egreso', 'Acceso a la planta, aberturas, burletes y vehículos', 10 where not exists (select 1 from sectores where lower(nombre) = lower('Ingreso y egreso'));
insert into sectores (nombre, detalle, orden) select 'Filtro sanitario', 'Lavado de manos antes de entrar a elaborar', 20 where not exists (select 1 from sectores where lower(nombre) = lower('Filtro sanitario'));
insert into sectores (nombre, detalle, orden) select 'Personal', 'Uniforme, cofia, carnet y hábitos de manipulación', 30 where not exists (select 1 from sectores where lower(nombre) = lower('Personal'));
insert into sectores (nombre, detalle, orden) select 'Elaboración', 'Ósmosis, fabricadora de hielo, cámara de elaboración y orden del sector', 40 where not exists (select 1 from sectores where lower(nombre) = lower('Elaboración'));
insert into sectores (nombre, detalle, orden) select 'Envasado', 'Envasadora, selladora, higiene, lote y POES', 50 where not exists (select 1 from sectores where lower(nombre) = lower('Envasado'));
insert into sectores (nombre, detalle, orden) select 'Producto terminado', 'Cámara y freezers exclusivos, rotación, temperatura y muestra testigo', 60 where not exists (select 1 from sectores where lower(nombre) = lower('Producto terminado'));
insert into sectores (nombre, detalle, orden) select 'Depósito de envases', 'Guarda de envases, separados de limpieza y de mantenimiento', 70 where not exists (select 1 from sectores where lower(nombre) = lower('Depósito de envases'));
insert into sectores (nombre, detalle, orden) select 'Recepción de envases', 'Descarga, higiene del transporte y registro de recepción', 80 where not exists (select 1 from sectores where lower(nombre) = lower('Recepción de envases'));
insert into sectores (nombre, detalle, orden) select 'Expedición', 'Despacho en transporte habilitado y con frío', 90 where not exists (select 1 from sectores where lower(nombre) = lower('Expedición'));
insert into sectores (nombre, detalle, orden) select 'Limpieza y productos químicos', 'Depósito bajo llave, envases originales y útiles aptos', 100 where not exists (select 1 from sectores where lower(nombre) = lower('Limpieza y productos químicos'));
insert into sectores (nombre, detalle, orden) select 'Baño y vestuario', 'Sanitarios, lavado de manos y ropa de planta', 110 where not exists (select 1 from sectores where lower(nombre) = lower('Baño y vestuario'));
insert into sectores (nombre, detalle, orden) select 'Devoluciones y no conformes', 'Producto apartado y cuarentena de lote', 120 where not exists (select 1 from sectores where lower(nombre) = lower('Devoluciones y no conformes'));
insert into sectores (nombre, detalle, orden) select 'Mantenimiento', 'Sector aislado y equipos fuera de uso', 130 where not exists (select 1 from sectores where lower(nombre) = lower('Mantenimiento'));
insert into sectores (nombre, detalle, orden) select 'Residuos', 'Tachos identificados, con bolsa y tapa', 140 where not exists (select 1 from sectores where lower(nombre) = lower('Residuos'));
insert into sectores (nombre, detalle, orden) select 'Plagas', 'Cierres, trampas y documentación del servicio', 150 where not exists (select 1 from sectores where lower(nombre) = lower('Plagas'));
insert into sectores (nombre, detalle, orden) select 'Luminarias y señalización', 'Luces protegidas y cartelería de cada zona', 160 where not exists (select 1 from sectores where lower(nombre) = lower('Luminarias y señalización'));
insert into sectores (nombre, detalle, orden) select 'Documentación y registros', 'Habilitaciones, manual, análisis de agua y planillas de la planta', 170 where not exists (select 1 from sectores where lower(nombre) = lower('Documentación y registros'));
insert into sectores (nombre, detalle, orden) select 'Frutas congeladas', 'Proyecto de ampliación de rubro y requisitos de HACCP', 180 where not exists (select 1 from sectores where lower(nombre) = lower('Frutas congeladas'));
insert into items_control (sector_id, texto, orden) select s.id, 'Sin aberturas por donde puedan entrar plagas; burletes en puertas y ventanas', 10 from sectores s where s.nombre = 'Ingreso y egreso' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin aberturas por donde puedan entrar plagas; burletes en puertas y ventanas');
insert into items_control (sector_id, texto, orden) select s.id, 'Área desalojada, sin vehículos permaneciendo adentro', 20 from sectores s where s.nombre = 'Ingreso y egreso' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Área desalojada, sin vehículos permaneciendo adentro');
insert into items_control (sector_id, texto, orden) select s.id, 'Mallas mosquiteras en ventilación y desagües', 30 from sectores s where s.nombre = 'Ingreso y egreso' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Mallas mosquiteras en ventilación y desagües');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin humedad ni desprendimiento de paredes', 40 from sectores s where s.nombre = 'Ingreso y egreso' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin humedad ni desprendimiento de paredes');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin elementos ajenos a la producción de hielo', 50 from sectores s where s.nombre = 'Ingreso y egreso' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin elementos ajenos a la producción de hielo');
insert into items_control (sector_id, texto, orden) select s.id, 'Pileta exclusiva para lavado de manos, con agua potable', 10 from sectores s where s.nombre = 'Filtro sanitario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Pileta exclusiva para lavado de manos, con agua potable');
insert into items_control (sector_id, texto, orden) select s.id, 'Jabón líquido y desinfectante, o alcohol al 70%', 20 from sectores s where s.nombre = 'Filtro sanitario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Jabón líquido y desinfectante, o alcohol al 70%');
insert into items_control (sector_id, texto, orden) select s.id, 'Toallas de papel, cepillo de uñas y cartel de lavado de manos', 30 from sectores s where s.nombre = 'Filtro sanitario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Toallas de papel, cepillo de uñas y cartel de lavado de manos');
insert into items_control (sector_id, texto, orden) select s.id, 'Cesto con bolsa y tapa', 40 from sectores s where s.nombre = 'Filtro sanitario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cesto con bolsa y tapa');
insert into items_control (sector_id, texto, orden) select s.id, 'Insumos repuestos antes de entrar a planta: jabón bactericida y alcohol', 50 from sectores s where s.nombre = 'Filtro sanitario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Insumos repuestos antes de entrar a planta: jabón bactericida y alcohol');
insert into items_control (sector_id, texto, orden) select s.id, 'Uniforme claro, completo, sin botones ni bolsillos, y limpio', 10 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Uniforme claro, completo, sin botones ni bolsillos, y limpio');
insert into items_control (sector_id, texto, orden) select s.id, 'Cofia para quien manipula alimento; pantalón de trabajo cuando corresponde', 20 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cofia para quien manipula alimento; pantalón de trabajo cuando corresponde');
insert into items_control (sector_id, texto, orden) select s.id, 'Carnet de manipulador al día, también en logística si toca el producto', 30 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Carnet de manipulador al día, también en logística si toca el producto');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin uñas largas o pintadas, maquillaje, perfume, alhajas ni piercing', 40 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin uñas largas o pintadas, maquillaje, perfume, alhajas ni piercing');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin heridas expuestas en las manos', 50 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin heridas expuestas en las manos');
insert into items_control (sector_id, texto, orden) select s.id, 'Lavado de manos al cambiar de tarea y hábitos correctos de manipulación', 60 from sectores s where s.nombre = 'Personal' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Lavado de manos al cambiar de tarea y hábitos correctos de manipulación');
insert into items_control (sector_id, texto, orden) select s.id, 'Ósmosis inversa en marcha y con los parámetros del equipo correctos', 10 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Ósmosis inversa en marcha y con los parámetros del equipo correctos');
insert into items_control (sector_id, texto, orden) select s.id, 'Fabricadora de hielo encendida y en condiciones', 20 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Fabricadora de hielo encendida y en condiciones');
insert into items_control (sector_id, texto, orden) select s.id, 'Cámara exclusiva de elaboración, rotulada, sin producto envasado adentro', 30 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cámara exclusiva de elaboración, rotulada, sin producto envasado adentro');
insert into items_control (sector_id, texto, orden) select s.id, 'Freezers y cámaras numerados, con leyenda Elaboración o Producto terminado, y carteles que resistan la humedad', 40 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Freezers y cámaras numerados, con leyenda Elaboración o Producto terminado, y carteles que resistan la humedad');
insert into items_control (sector_id, texto, orden) select s.id, 'Cortina sanitaria de lamas completa y de material sanitario', 50 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cortina sanitaria de lamas completa y de material sanitario');
insert into items_control (sector_id, texto, orden) select s.id, 'Nada debajo ni encima de los equipos y de las cámaras', 60 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Nada debajo ni encima de los equipos y de las cámaras');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin madera, trapos, esponjas, cubeteras, baldes ni cabos de madera', 70 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin madera, trapos, esponjas, cubeteras, baldes ni cabos de madera');
insert into items_control (sector_id, texto, orden) select s.id, 'Cajones y tachos sanos, de color claro y aptos; sin bidones cortados', 80 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cajones y tachos sanos, de color claro y aptos; sin bidones cortados');
insert into items_control (sector_id, texto, orden) select s.id, 'Cables y tableros cubiertos; sin óxido ni superficies percudidas', 90 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cables y tableros cubiertos; sin óxido ni superficies percudidas');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin químicos, alimentos, mate, tazas ni objetos personales', 100 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin químicos, alimentos, mate, tazas ni objetos personales');
insert into items_control (sector_id, texto, orden) select s.id, 'Tarimas plásticas: el producto no toca el piso', 110 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Tarimas plásticas: el producto no toca el piso');
insert into items_control (sector_id, texto, orden) select s.id, 'Burletes, pisos y paredes sin incrustaciones ni deterioro', 120 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Burletes, pisos y paredes sin incrustaciones ni deterioro');
insert into items_control (sector_id, texto, orden) select s.id, 'Desagües y piletas limpios, con malla', 130 from sectores s where s.nombre = 'Elaboración' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Desagües y piletas limpios, con malla');
insert into items_control (sector_id, texto, orden) select s.id, 'Higiene del área, de la envasadora y de la selladora antes de producir', 10 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Higiene del área, de la envasadora y de la selladora antes de producir');
insert into items_control (sector_id, texto, orden) select s.id, 'Limpieza profunda: residuos, detergente alimentario, enjuague y desinfección', 20 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Limpieza profunda: residuos, detergente alimentario, enjuague y desinfección');
insert into items_control (sector_id, texto, orden) select s.id, 'Productos de limpieza aprobados, en envase original, e incluidos en el POES', 30 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Productos de limpieza aprobados, en envase original, e incluidos en el POES');
insert into items_control (sector_id, texto, orden) select s.id, 'Registros de POES completos', 40 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registros de POES completos');
insert into items_control (sector_id, texto, orden) select s.id, 'Tacho identificado como residuos, con bolsa y tapa', 50 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Tacho identificado como residuos, con bolsa y tapa');
insert into items_control (sector_id, texto, orden) select s.id, 'Cartelería durable y mesadas higiénicas, no apoyadas en el piso', 60 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cartelería durable y mesadas higiénicas, no apoyadas en el piso');
insert into items_control (sector_id, texto, orden) select s.id, 'Hielo envasado separado del hielo sin envasar, en equipos distintos y rotulados', 70 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Hielo envasado separado del hielo sin envasar, en equipos distintos y rotulados');
insert into items_control (sector_id, texto, orden) select s.id, 'Bolsa con vencimiento y lote, sellado correcto, y colocada en el bin', 80 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Bolsa con vencimiento y lote, sellado correcto, y colocada en el bin');
insert into items_control (sector_id, texto, orden) select s.id, 'Registro de producción con lote, formato, envases, cantidad y responsable', 90 from sectores s where s.nombre = 'Envasado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registro de producción con lote, formato, envases, cantidad y responsable');
insert into items_control (sector_id, texto, orden) select s.id, 'Solo hielo embolsado, en el equipo de frío exclusivo de producto terminado', 10 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Solo hielo embolsado, en el equipo de frío exclusivo de producto terminado');
insert into items_control (sector_id, texto, orden) select s.id, 'Bins plásticos o pallet de PVC; nunca sobre el piso de la cámara', 20 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Bins plásticos o pallet de PVC; nunca sobre el piso de la cámara');
insert into items_control (sector_id, texto, orden) select s.id, 'Rotación: lo nuevo entra por la izquierda y lo más viejo sale por la derecha', 30 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Rotación: lo nuevo entra por la izquierda y lo más viejo sale por la derecha');
insert into items_control (sector_id, texto, orden) select s.id, 'Pasillos libres y producto a no menos de 14 cm de la pared', 40 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Pasillos libres y producto a no menos de 14 cm de la pared');
insert into items_control (sector_id, texto, orden) select s.id, 'Burletes sanos y equipos sin escarcha que impida el cierre o la higiene', 50 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Burletes sanos y equipos sin escarcha que impida el cierre o la higiene');
insert into items_control (sector_id, texto, orden) select s.id, 'Termómetro o datalogger por equipo, encendido y en servicio; hay termómetro patrón', 60 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Termómetro o datalogger por equipo, encendido y en servicio; hay termómetro patrón');
insert into items_control (sector_id, texto, orden) select s.id, 'Registro de temperatura de la cámara de semielaborado, la de producto terminado y los freezers', 70 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registro de temperatura de la cámara de semielaborado, la de producto terminado y los freezers');
insert into items_control (sector_id, texto, orden) select s.id, 'Muestra testigo de cada lote, guardada hasta el vencimiento', 80 from sectores s where s.nombre = 'Producto terminado' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Muestra testigo de cada lote, guardada hasta el vencimiento');
insert into items_control (sector_id, texto, orden) select s.id, 'Sector propio, con cartelería, ordenado por tipo de envase', 10 from sectores s where s.nombre = 'Depósito de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sector propio, con cartelería, ordenado por tipo de envase');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin herramientas, productos de limpieza ni alimentos', 20 from sectores s where s.nombre = 'Depósito de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin herramientas, productos de limpieza ni alimentos');
insert into items_control (sector_id, texto, orden) select s.id, 'Piso despejado; envases sobre tarima o estante', 30 from sectores s where s.nombre = 'Depósito de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Piso despejado; envases sobre tarima o estante');
insert into items_control (sector_id, texto, orden) select s.id, 'Los envases nuevos quedan atrás o abajo, para rotar', 40 from sectores s where s.nombre = 'Depósito de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Los envases nuevos quedan atrás o abajo, para rotar');
insert into items_control (sector_id, texto, orden) select s.id, 'Cada recepción tiene lote interno con la fecha de ingreso', 50 from sectores s where s.nombre = 'Depósito de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cada recepción tiene lote interno con la fecha de ingreso');
insert into items_control (sector_id, texto, orden) select s.id, 'Hay una persona a cargo, preferentemente fuera del horario de producción', 10 from sectores s where s.nombre = 'Recepción de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Hay una persona a cargo, preferentemente fuera del horario de producción');
insert into items_control (sector_id, texto, orden) select s.id, 'Se mira la higiene del transporte antes de descargar', 20 from sectores s where s.nombre = 'Recepción de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Se mira la higiene del transporte antes de descargar');
insert into items_control (sector_id, texto, orden) select s.id, 'Nada de lo recibido queda apoyado en el piso', 30 from sectores s where s.nombre = 'Recepción de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Nada de lo recibido queda apoyado en el piso');
insert into items_control (sector_id, texto, orden) select s.id, 'Registro de recepción completo: producto, remito, cantidad, lote, higiene y responsable', 40 from sectores s where s.nombre = 'Recepción de envases' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registro de recepción completo: producto, remito, cantidad, lote, higiene y responsable');
insert into items_control (sector_id, texto, orden) select s.id, 'Transporte habilitado, con equipo de refrigeración', 10 from sectores s where s.nombre = 'Expedición' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Transporte habilitado, con equipo de refrigeración');
insert into items_control (sector_id, texto, orden) select s.id, 'Se controla la higiene del vehículo antes de cargar', 20 from sectores s where s.nombre = 'Expedición' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Se controla la higiene del vehículo antes de cargar');
insert into items_control (sector_id, texto, orden) select s.id, 'La carga va en bins plásticos, que vuelven vacíos', 30 from sectores s where s.nombre = 'Expedición' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'La carga va en bins plásticos, que vuelven vacíos');
insert into items_control (sector_id, texto, orden) select s.id, 'Registro de despacho con fecha, remito, higiene, control y responsable', 40 from sectores s where s.nombre = 'Expedición' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registro de despacho con fecha, remito, higiene, control y responsable');
insert into items_control (sector_id, texto, orden) select s.id, 'Depósito cerrado con llave, exclusivo y señalizado', 10 from sectores s where s.nombre = 'Limpieza y productos químicos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Depósito cerrado con llave, exclusivo y señalizado');
insert into items_control (sector_id, texto, orden) select s.id, 'Ahí están la limpieza y los de producción, como sal y lavandina', 20 from sectores s where s.nombre = 'Limpieza y productos químicos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Ahí están la limpieza y los de producción, como sal y lavandina');
insert into items_control (sector_id, texto, orden) select s.id, 'Envases originales y rotulados, con aprobación; no se fraccionan ni se trasvasan', 30 from sectores s where s.nombre = 'Limpieza y productos químicos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Envases originales y rotulados, con aprobación; no se fraccionan ni se trasvasan');
insert into items_control (sector_id, texto, orden) select s.id, 'No hay químicos en elaboración, envasado, baños ni depósito de envases', 40 from sectores s where s.nombre = 'Limpieza y productos químicos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'No hay químicos en elaboración, envasado, baños ni depósito de envases');
insert into items_control (sector_id, texto, orden) select s.id, 'Cepillos aptos para contacto con alimento, identificados', 50 from sectores s where s.nombre = 'Limpieza y productos químicos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cepillos aptos para contacto con alimento, identificados');
insert into items_control (sector_id, texto, orden) select s.id, 'Carteles de baño y vestuario, y la puerta permanece cerrada', 10 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Carteles de baño y vestuario, y la puerta permanece cerrada');
insert into items_control (sector_id, texto, orden) select s.id, 'Agua, jabón líquido, toallas, desinfectante e instructivo de lavado de manos', 20 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Agua, jabón líquido, toallas, desinfectante e instructivo de lavado de manos');
insert into items_control (sector_id, texto, orden) select s.id, 'Tachos con bolsa y tapa', 30 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Tachos con bolsa y tapa');
insert into items_control (sector_id, texto, orden) select s.id, 'Armario para la ropa con la que se entra a planta', 40 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Armario para la ropa con la que se entra a planta');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin productos químicos ni alimentos', 50 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin productos químicos ni alimentos');
insert into items_control (sector_id, texto, orden) select s.id, 'Sanitarios separados del área de elaboración', 60 from sectores s where s.nombre = 'Baño y vestuario' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sanitarios separados del área de elaboración');
insert into items_control (sector_id, texto, orden) select s.id, 'Zona delimitada y señalizada', 10 from sectores s where s.nombre = 'Devoluciones y no conformes' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Zona delimitada y señalizada');
insert into items_control (sector_id, texto, orden) select s.id, 'El producto no conforme está separado del apto', 20 from sectores s where s.nombre = 'Devoluciones y no conformes' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'El producto no conforme está separado del apto');
insert into items_control (sector_id, texto, orden) select s.id, 'Si un lote no cumple, queda identificado y en cuarentena', 30 from sectores s where s.nombre = 'Devoluciones y no conformes' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Si un lote no cumple, queda identificado y en cuarentena');
insert into items_control (sector_id, texto, orden) select s.id, 'Hay un solo sector de mantenimiento, aislado de la producción y con cartel', 10 from sectores s where s.nombre = 'Mantenimiento' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Hay un solo sector de mantenimiento, aislado de la producción y con cartel');
insert into items_control (sector_id, texto, orden) select s.id, 'Los equipos fuera de uso están aparte, con cartel de fuera de uso', 20 from sectores s where s.nombre = 'Mantenimiento' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Los equipos fuera de uso están aparte, con cartel de fuera de uso');
insert into items_control (sector_id, texto, orden) select s.id, 'Contenedores identificados, con cartel, tapa y bolsa', 10 from sectores s where s.nombre = 'Residuos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Contenedores identificados, con cartel, tapa y bolsa');
insert into items_control (sector_id, texto, orden) select s.id, 'No se acumulan residuos ni materiales en desuso', 20 from sectores s where s.nombre = 'Residuos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'No se acumulan residuos ni materiales en desuso');
insert into items_control (sector_id, texto, orden) select s.id, 'El flujo de residuos no se cruza con el producto', 30 from sectores s where s.nombre = 'Residuos' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'El flujo de residuos no se cruza con el producto');
insert into items_control (sector_id, texto, orden) select s.id, 'Aberturas selladas, mosquiteros y protección debajo de las rejillas', 10 from sectores s where s.nombre = 'Plagas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Aberturas selladas, mosquiteros y protección debajo de las rejillas');
insert into items_control (sector_id, texto, orden) select s.id, 'Trampas colocadas según el plano de cebaderas', 20 from sectores s where s.nombre = 'Plagas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Trampas colocadas según el plano de cebaderas');
insert into items_control (sector_id, texto, orden) select s.id, 'Servicio con habilitación, productos aprobados, carnet del aplicador y constancia del mes', 30 from sectores s where s.nombre = 'Plagas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Servicio con habilitación, productos aprobados, carnet del aplicador y constancia del mes');
insert into items_control (sector_id, texto, orden) select s.id, 'Sin plagas, excrementos ni animales a la vista', 40 from sectores s where s.nombre = 'Plagas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Sin plagas, excrementos ni animales a la vista');
insert into items_control (sector_id, texto, orden) select s.id, 'Luminarias LED con precinto, o vidrio con protección; limpias y enteras', 10 from sectores s where s.nombre = 'Luminarias y señalización' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Luminarias LED con precinto, o vidrio con protección; limpias y enteras');
insert into items_control (sector_id, texto, orden) select s.id, 'Cartelería visible de elaboración, envasado, producto terminado y envases', 20 from sectores s where s.nombre = 'Luminarias y señalización' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Cartelería visible de elaboración, envasado, producto terminado y envases');
insert into items_control (sector_id, texto, orden) select s.id, 'También señalizados limpieza, baño, vestuario, lavado de manos, tanque pulmón, tanque de agua filtrada y oficina', 30 from sectores s where s.nombre = 'Luminarias y señalización' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'También señalizados limpieza, baño, vestuario, lavado de manos, tanque pulmón, tanque de agua filtrada y oficina');
insert into items_control (sector_id, texto, orden) select s.id, 'Habilitación municipal disponible', 10 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Habilitación municipal disponible');
insert into items_control (sector_id, texto, orden) select s.id, 'Manual de buenas prácticas vigente y procedimientos de elaboración, guarda y expedición', 20 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Manual de buenas prácticas vigente y procedimientos de elaboración, guarda y expedición');
insert into items_control (sector_id, texto, orden) select s.id, 'Croquis de residuos, personas y producto, más el layout de la planta', 30 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Croquis de residuos, personas y producto, más el layout de la planta');
insert into items_control (sector_id, texto, orden) select s.id, 'Análisis de agua fisicoquímico y microbiológico', 40 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Análisis de agua fisicoquímico y microbiológico');
insert into items_control (sector_id, texto, orden) select s.id, 'Registros de limpieza, producción, temperaturas, lote y despacho a mano en la visita', 50 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Registros de limpieza, producción, temperaturas, lote y despacho a mano en la visita');
insert into items_control (sector_id, texto, orden) select s.id, 'Evaluación de proveedores al día', 60 from sectores s where s.nombre = 'Documentación y registros' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Evaluación de proveedores al día');
insert into items_control (sector_id, texto, orden) select s.id, 'Se revisa el avance del proyecto de frutas congeladas y la ampliación de rubro', 10 from sectores s where s.nombre = 'Frutas congeladas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Se revisa el avance del proyecto de frutas congeladas y la ampliación de rubro');
insert into items_control (sector_id, texto, orden) select s.id, 'Si se elaboran, industrializan o fraccionan vegetales congelados, está previsto el HACCP del Código Alimentario', 20 from sectores s where s.nombre = 'Frutas congeladas' and not exists (select 1 from items_control i where i.sector_id = s.id and i.texto = 'Si se elaboran, industrializan o fraccionan vegetales congelados, está previsto el HACCP del Código Alimentario');
