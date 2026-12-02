import type { BlotClauseOperator, BlotClauseUnaryOperator,
	BlotClauseBinaryOperator, BlotVariable } from '@/types/registry'
import { useQuillRef } from '@/quill/useQuillRef'

export function ExpresionBuilder({
	variables, expresion, setExpresion
} : {
	variables: Record<number, BlotVariable>
	expresion: BlotClauseOperator
	setExpresion: (expresion: BlotClauseOperator) => void
}) {
	const [wrapperRef, quillRef] = useQuillRef(false)

	function addOperator(type: string) {
		const quill = quillRef.current
		if (!quill) {
			return
		}

		if (type == 'y' || type == 'o' || type == 'nop') {
			return
		}

		const operator1 =
			type == 'negar' ? {
				operatorName: type,
				variableName: '',
				variableType: 'boolean'
			} as BlotClauseUnaryOperator : {
				operatorName: type,
				variableName1: '',
				variableName2: '',
				parametro1: undefined,
				variableType: 'number'
			} as BlotClauseBinaryOperator

		// Por ahora no se manejan operaciones 'y' y 'o'
		const operator2 = undefined

		const mainOperator: BlotClauseOperator = {
			type: type as BlotClauseOperator['type'],
			operator1: operator1,
			operator2: operator2
		} as BlotClauseOperator
	}

	function deleteOperator() {
		return
	}

	return (
		<>
		<div id='expresion-toolbar'>
			<button onClick={() => addOperator('negar')}>Negación</button>

			<button onClick={() => addOperator('es mayor que')}>Mayor que</button>
			<button onClick={() => addOperator('es menor que')}>Menor que</button>
			<button onClick={() => addOperator('es mayor o igual que')}>Mayor o igual que</button>
			<button onClick={() => addOperator('es menor o igual que')}>Menor o igual que</button>

			<button onClick={() => addOperator('es igual que')}>Es igual que</button>
			<button onClick={() => addOperator('no es igual que')}>No es igual que</button>
			
			<button onClick={() => deleteOperator()}>Eliminar</button>
			{
				// <!-- <button onClick={() => addOperator('y')}>Y (ambos)</button> -->
				// <!-- <button onClick={() => addOperator('o')}>O (al menos uno o ambos, cualquiera)</button> -->
			}
		</div>
		<div>
		{expresion && expresion.type == 'negar' ? (
			<>
			<select
				value={expresion.operator1.variableName ?? ''}
				onChange={(e) => setExpresion({...expresion, operator1: {...expresion.operator1, variableName: e.target.value}})}
				required
			>
				{Object.values(variables).map((variable) =>
					variable.variableType == 'boolean' && (
						<option value={variable.variableName}>{variable.variableName}</option>
					)
				)}
			</select>
			</>
		) : expresion.operator1 && (
			<>
			<select
				value={expresion.operator1.variableType ?? 'number'}
				onChange={(e) => setExpresion({
					...expresion,
					operator1: {
						...expresion.operator1,
						variableType: e.target.value as BlotClauseBinaryOperator['variableType']
					} as BlotClauseBinaryOperator })}
			>
				<option value='number'>Número</option>
				<option disabled={expresion.type != 'es igual que' && expresion.type != 'no es igual que'} value='string'>Cadena de texto</option>
				<option disabled={expresion.type != 'es igual que' && expresion.type != 'no es igual que'} value='boolean'>Sí o No</option>
			</select>
			<select
				value={expresion.operator1.variableName1 ?? ''}
				onChange={(e) => setExpresion({
					...expresion,
					operator1: {
						...expresion.operator1,
						variableName1: e.target.value
					}})}
				required
			>
				{Object.values(variables).map((variable) =>
					variable.variableType == expresion.operator1.variableType && (
						<option value={variable.variableName}>{variable.variableName}</option>
					)
				)}
			</select>
			<input
				type='checkbox'
				onChange={(e) => setExpresion({
					...expresion,
					operator1: {
						...expresion.operator1,
						parametro1: e.target.value == 'true' ? '' : undefined
					} as BlotClauseBinaryOperator })}
			>Comparar con un valor constante</input>
			{ expresion.operator1.parametro1 != undefined ? (
				<input
					value={String(expresion.operator1.parametro1) ?? ''}
					onChange={(e) => setExpresion({
						...expresion,
						operator1: {
							...expresion.operator1,
							parametro1: e.target.value
						} as BlotClauseBinaryOperator })}
					required
					disabled={expresion.operator1.parametro1 != undefined}
				/>
			) : (
				<select
					value={expresion.operator1.variableName2 ?? ''}
					onChange={(e) => setExpresion({
						...expresion,
						operator1: {
							...expresion.operator1,
							variableName2: e.target.value
						} as BlotClauseBinaryOperator })}
					required
					disabled={expresion.operator1.parametro1 != undefined}
				>
					{Object.values(variables).map((variable) =>
						variable.variableType == expresion.operator1.variableType
						&& variable.variableName != expresion.operator1.variableName1 && (
							<option value={variable.variableName}>{variable.variableName}</option>
						)
					)}
				</select>
			) }
			</>
		)}
		</div>
		<div ref={wrapperRef}></div>
		</>
	)
}
