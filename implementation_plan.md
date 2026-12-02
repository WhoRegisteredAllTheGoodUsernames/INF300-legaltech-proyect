# Plan de Implementación: Generador Paramétrico de Contratos

## Goal Description

Completar la aplicación client-side de generación paramétrica de contratos sobre React + Vite + TypeScript + Quill + Dexie (IndexedDB), cubriendo de extremo a extremo:
1. **Editor de plantillas funcional**: carga/guardado/eliminación de plantillas en IndexedDB, almacenamiento de `Contact` (roles) y `Variable` en el JSON de la plantilla fuera del flujo de texto de Quill, inserción/edición de `ContactAttr`, `Field` y `Clause`, y constructor de expresiones (`ExpresionBuilder`) con comparaciones básicas y negación (sin `y`/`o`/paréntesis, con coincidencia estricta de tipos incluyendo `date`).
2. **Arquitectura modular y limpia**:
   - Todas las declaraciones de tipos e interfaces centralizadas en `src/types/`.
   - Valores por defecto de expresiones (`DEFAULT_CLAUSE_EXPRESION` para `'nop'`) en `src/types/registry.ts`.
   - Diccionario centralizado de errores por entidad/código en `src/utils/entityErrors.ts`.
   - Helpers genéricos de CRUD con validaciones específicas por entidad en `src/quill/contract-utils.ts` y lógica plana (sin anidamiento profundo).
   - Formularios y ventanas separados en componentes pequeños dentro de `src/components/quill/`, renombrando el componente principal a `ParametricTemplateManager`.
3. **Generación de documentos (`DocumentView`)**: extracción de roles, campos, variables y cláusulas; vinculación con contactos de `db.directory`; evaluación en tiempo real de cláusulas; vista previa de **solo lectura** en Quill; bloqueo de exportación ante datos faltantes.
4. **Exportación a PDF y Word (.docx)**: mediante `jspdf` y `docx` preservando formato básico de Quill y fechas en formato chileno `DD/MM/AAAA`.

---

## User Review Required

> [!IMPORTANT]
> **Reorganización de componentes Quill**: Se moverán/reemplazarán `src/quill/contract.tsx` (`ContractToolbar`) y `src/components/ExpresionBuilder.tsx` hacia `src/components/quill/`, renombrando `ContractToolbar` a `ParametricTemplateManager` y dividiendo cada formulario en su propio archivo (`ContactRolesPanel.tsx`, `VariablesPanel.tsx`, `ContactAttrPanel.tsx`, `FieldPanel.tsx`, `ClausePanel.tsx`, `ExpresionBuilder.tsx`).

> [!IMPORTANT]
> **Todos los tipos en `src/types/`**: Se moverán `TemplatePayload`, `ContactAssignments`, `ParamValue`, `ParamValues`, `ExtractedTemplateParams`, `DeltaLine`, `EmbedOccurrence`, `ClauseOccurrence` y `DEFAULT_CLAUSE_EXPRESION` a `src/types/`, eliminando declaraciones `type`/`interface` locales de `src/utils/` y `src/quill/`.

---

## Proposed Changes

### 1. Centralización de Tipos y Errores

#### [MODIFY] [template.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/types/template.ts)
- Agregar `TemplatePayload` (`{ delta: { ops: Op[] }; contacts: BlotContact[]; variables: BlotVariable[] }`).

#### [MODIFY] [registry.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/types/registry.ts)
- Mantener `ParamType`, `ContactAttrKey`, `BlotContact`, `BlotContactAttr`, `BlotField`, `BlotVariable`, `BlotClauseOperator`, `BlotClause`.
- Exportar `DEFAULT_CLAUSE_EXPRESION: BlotClauseOperator = { type: 'nop', operator1: null, operator2: null }` aquí para reutilizarlo en todo el proyecto.

#### [NEW] [contract.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/types/contract.ts)
- Centralizar tipos de resolución, editor y CRUD:
  - `ContactAssignments`, `ParamValue`, `ParamValues`, `ExtractedTemplateParams`, `DeltaLine`
  - `EmbedOccurrence<T>`, `ClauseOccurrence`
  - `ParametricEntityType = 'contact' | 'variable' | 'contact_attr' | 'field' | 'clause'`
  - `EntityErrorCode` (`'EMPTY_REQUIRED' | 'DUPLICATE' | 'IN_USE' | 'TYPE_LOCKED' | 'NOT_SELECTED' | 'TYPE_MISMATCH'`)
  - `EntityCrudValidation<T>` y `EntityCrudResult<T>`

#### [NEW] [entityErrors.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/entityErrors.ts)
- Diccionario `ENTITY_ERROR_MESSAGES[entity][code]` en español y helper `getEntityError(entity, code, detail?)` para mapear errores consistentes en toda la UI paramétrica.

---

### 2. Utilidades Limpias (sin declaraciones de tipos locales)

#### [MODIFY] [templatePayload.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/templatePayload.ts)
- Importar `TemplatePayload` desde `@/types/template` (eliminar `export type TemplatePayload` local).

#### [MODIFY] [contractResolver.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/contractResolver.ts)
- Importar `ContactAssignments`, `ParamValue`, `ParamValues`, `ExtractedTemplateParams`, `DeltaLine` desde `@/types/contract` (eliminar declaraciones `type` locales).

#### [MODIFY] [expression.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/expression.ts)
- Eliminar `EMPTY_EXPRESION` local e importar `DEFAULT_CLAUSE_EXPRESION` desde `@/types/registry`.

#### [MODIFY] [contract-utils.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/quill/contract-utils.ts)
- Importar `EmbedOccurrence`, `ClauseOccurrence`, `EntityCrudResult` desde `@/types/contract` (eliminar declaraciones `type` locales).
- **Simplificar `findClauseBlocks`**: extraer helpers planos (`extractDeltaLines`, `isSameClause`) con retornos/continúes tempranos para reducir la profundidad de anidamiento a máximo 2 niveles.
- **Helpers genéricos de CRUD**:
  - `upsertEntity<T>(items, item, options)`: maneja validación de unicidad, regla de creación vs edición y hook opcional `validate` / `onBeforeSave` para reglas específicas de la entidad.
  - `removeEntity<T>(items, target, options)`: maneja hook `checkDependency` (por ejemplo, impedir borrar `Contact` en uso o `Variable` usada en cláusulas) y eliminación.

---

### 3. Componentes Modulares en `src/components/quill/`

#### [MOVE] [contract.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/quill/contract.tsx) -> `trash/contract.tsx`
#### [MOVE] [ExpresionBuilder.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/ExpresionBuilder.tsx) -> `trash/ExpresionBuilder.tsx`
- Mover ambos archivos reemplazados a `trash/` en la raíz del proyecto para revisión manual posterior, en lugar de eliminarlos.

#### [MODIFY] [eslint.config.js](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/eslint.config.js)
- Agregar `'trash'` a `globalIgnores(['dist', 'trash'])` para que ESLint no analice los archivos archivados.

#### [NEW] [ParametricTemplateManager.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/ParametricTemplateManager.tsx)
- Reemplaza a `ContractToolbar` con un nombre descriptivo.
- Renderiza únicamente la barra de pestañas (`Personas`, `Variables`, `Dato de persona`, `Campo`, `Cláusulas`), el mensaje de error global y delega el formulario/vista al componente hijo correspondiente.

#### [NEW] [ContactRolesPanel.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/ContactRolesPanel.tsx)
- Lista y formulario CRUD de roles de persona usando `upsertEntity` / `removeEntity` y `getEntityError('contact', ...)`.

#### [NEW] [VariablesPanel.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/VariablesPanel.tsx)
- Lista y formulario CRUD de variables usando `upsertEntity` / `removeEntity`, `getEntityError('variable', ...)`, bloqueo de cambio de tipo si está en uso y renombrado automático en cláusulas.

#### [NEW] [ContactAttrPanel.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/ContactAttrPanel.tsx)
- Selector de rol + atributo de contacto + etiqueta visible, inserción en cursor y listado de ocurrencias insertadas con botón para quitar del texto.

#### [NEW] [FieldPanel.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/FieldPanel.tsx)
- Formulario de inserción de `Field`, barra de reutilización de campos existentes y listado de ocurrencias insertadas.

#### [NEW] [ClausePanel.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/ClausePanel.tsx)
- Listado de cláusulas existentes en el editor (`Editar condición` / `Quitar cláusula`) y formulario de creación/edición usando `ExpresionBuilder` y `DEFAULT_CLAUSE_EXPRESION`.

#### [NEW] [ExpresionBuilder.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/quill/ExpresionBuilder.tsx)
- Constructor de expresiones modulado con sub-componentes limpios (`ConstantValueInput`, `UnaryExpressionRow`, `BinaryExpressionRow`), sin exponer `'nop'` al usuario, con validación estricta de tipos (`number`, `string`, `date`, `boolean`).

#### [MODIFY] [QuillEditor.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/QuillEditor.tsx)
- Importar `ParametricTemplateManager` desde `@/components/quill/ParametricTemplateManager`.

---

### 4. Vistas de Plantillas, Documentos, Exportadores y Estilos

#### [MODIFY] [TemplateView.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/views/TemplateView.tsx)
- Distinguir estado cargando (`undefined`) vs plantilla no encontrada (`null`) al usar `useLiveQuery`.

#### [NEW] [exportPdf.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/exportPdf.ts)
- `buildContractPdf(ops)` y `downloadContractPdf(title, ops)` usando `jsPDF` (A4, ajuste de línea automático por palabra preservando `bold`/`italic`/`underline`/`strike`, encabezados H1-H3, listas ordenadas/viñetas, `blockquote`, alineación y saltos de página).

#### [NEW] [exportDocx.ts](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/utils/exportDocx.ts)
- `buildContractDocx(ops)` y `downloadContractDocx(title, ops)` usando `docx` (`Document`, `Paragraph`, `TextRun`, `HeadingLevel`, `AlignmentType`, listas numeradas/viñetas, `Packer.toBlob`).

#### [MODIFY] [DocumentView.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/views/DocumentView.tsx)
- Selección de plantilla con `DataList`.
- Disposición en 2 columnas:
  - Izquierda: asignación de contactos desde `db.directory`, inputs tipados para `Field` y `Variable`, y resumen en vivo del estado de cada cláusula (`Incluida` / `Excluida`).
  - Derecha: vista previa **solo lectura** en `QuillEditor` (`readOnly={true}`), validación de completitud (`validateContractInputs`) bloqueando exportación si faltan datos, y botones **Exportar a PDF** y **Exportar a Word (.docx)**.

#### [MODIFY] [IndexView.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/views/IndexView.tsx)
#### [MODIFY] [Navbar.tsx](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/components/Navbar.tsx)
- Usar `navigate` en `IndexView` y clases simples para barra horizontal en `Navbar`.

#### [MODIFY] [index.css](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/index.css)
#### [MODIFY] [App.css](file:///home/paula/docs/proyects/tareas/INF300-legaltech-proyect/src/App.css)
- Estilos HTML simples y funcionales: navbar, 2 columnas (`DirectoryView`, `DocumentView`), contraste legible en editor Quill, insignias diferenciadas para `.contact_attr` y `.field`, borde y etiqueta `::before` para `.clause-container` / `.clause`.

---

## Verification Plan

### Automated Tests & Static Checks
1. Compilación estricta TypeScript, ESLint y build de producción:
   - `npx tsc -b`
   - `npm run lint`
   - `npm run build`
2. Script de verificación automatizada en Node (`node --experimental-strip-types`) probando:
   - `date.ts`: formato chileno `DD/MM/AAAA` y conversiones locales sin desfase horario.
   - `templatePayload.ts`: serialización/deserialización de `{ delta, contacts, variables }` y retrocompatibilidad.
   - `contractResolver.ts` y `expression.ts`: evaluación de comparaciones y negación con tipos estrictos (`number`, `string`, `date`, `boolean`), rechazo de `'nop'`, validación de campos/contactos/variables faltantes, y resolución de Delta incluyendo/excluyendo cláusulas.
   - `exportPdf.ts` y `exportDocx.ts`: generación de buffers válidos (`%PDF-` y cabecera ZIP `PK` de `.docx`).

### Manual Verification
1. Ejecutar `npm run dev` y verificar en el navegador:
   - Crear/editar/eliminar contactos en `Directorio`.
   - Crear plantilla en `Plantillas` con personas, variables, atributos, campos y cláusulas; guardar, recargar y reabrir comprobando persistencia exacta.
   - En `Documentos`, verificar bloqueo de exportación cuando faltan datos, completar parámetros, observar actualización en tiempo real de la vista previa de solo lectura y descargar `.pdf` y `.docx`.
