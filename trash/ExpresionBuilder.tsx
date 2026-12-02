import type {
	BlotClauseBinaryOperator,
	BlotClauseOperator,
	BlotVariable,
	ParamType
} from '@/types/registry'
import { EMPTY_EXPRESION } from '@/utils/expression'

function isOrderOperator(type: BlotClauseOperator['type']): boolean {
	return (
		type === 'es mayor que' ||
		type === 'es menor que' ||
		type === 'es mayor o igual que' ||
		type === 'es menor o igual que'
	)
}

function defaultConstantForType(type: ParamType): number | string | boolean {
	switch (type) {
		case 'number':
			return 0
		case 'boolean':
			return false
		case 'string':
		case 'date':
			return ''
	}
}

export function ExpresionBuilder({
	variables,
	expresion,
	setExpresion
}: {
	variables: BlotVariable[]
	expresion: BlotClauseOperator
	setExpresion: (expresion: BlotClauseOperator) => void
}) {
	function selectOperator(
		type: Exclude<BlotClauseOperator['type'], 'nop'>
	) {
		if (type === 'negar') {
			const firstBool = variables.find((v) => v.variableType === 'boolean')
			setExpresion({
				type: 'negar',
				operator1: {
					operatorName: 'negar',
					variableName: firstBool?.variableName ?? '',
					variableType: 'boolean'
				},
				operator2: undefined
			})
			return
		}

		const prevType: ParamType =
			expresion.type !== 'nop' && expresion.type !== 'negar'
				? expresion.operator1.variableType
				: 'number'
		const nextType: ParamType =
			isOrderOperator(type) && prevType !== 'number' && prevType !== 'date'
				? 'number'
				: prevType
		const matchingVars = variables.filter((v) => v.variableType === nextType)

		setExpresion({
			type,
			operator1: {
				operatorName: type,
				variableName1: matchingVars[0]?.variableName ?? '',
				variableName2: '',
				parametro1: undefined,
				variableType: nextType
			} as BlotClauseBinaryOperator,
			operator2: undefined
		})
	}

	function resetOperator() {
		setExpresion(EMPTY_EXPRESION)
	}

	return (
		<div className='expression-builder'>
			<div id='expresion-toolbar' className='button-row'>
				<button type='button' onClick={() => selectOperator('negar')}>
					Negación
				</button>
				<button type='button' onClick={() => selectOperator('es mayor que')}>
					Mayor que
				</button>
				<button type='button' onClick={() => selectOperator('es menor que')}>
					Menor que
				</button>
				<button type='button' onClick={() => selectOperator('es mayor o igual que')}>
					Mayor o igual que
				</button>
				<button type='button' onClick={() => selectOperator('es menor o igual que')}>
					Menor o igual que
				</button>
				<button type='button' onClick={() => selectOperator('es igual que')}>
					Es igual que
				</button>
				<button type='button' onClick={() => selectOperator('no es igual que')}>
					No es igual que
				</button>
				<button type='button' onClick={resetOperator}>
					Limpiar
				</button>
			</div>

			<div className='expression-fields'>
				{expresion.type === 'nop' ? (
					<p className='hint-text'>
						Selecciona una operación para configurar la condición de la cláusula.
					</p>
				) : expresion.type === 'negar' ? (
					<div className='expression-row'>
						<span>NO</span>
						<select
							value={expresion.operator1.variableName}
							onChange={(e) =>
								setExpresion({
									...expresion,
									operator1: {
										...expresion.operator1,
										variableName: e.target.value
									}
								})
							}
						>
							<option value=''>-- Seleccionar variable (Sí o No) --</option>
							{variables
								.filter((v) => v.variableType === 'boolean')
								.map((variable) => (
									<option key={variable.variableName} value={variable.variableName}>
										{variable.variableName}
									</option>
								))}
						</select>
					</div>
				) : (
					<div className='expression-row'>
						<label>
							Tipo
							<select
								value={expresion.operator1.variableType}
								onChange={(e) => {
									const nextType = e.target.value as ParamType
									const matching = variables.filter(
										(v) => v.variableType === nextType
									)
									const usingConstant = expresion.operator1.variableName2 === undefined
									setExpresion({
										...expresion,
										operator1: {
											operatorName: expresion.type,
											variableType: nextType,
											variableName1: matching[0]?.variableName ?? '',
											...(usingConstant
												? {
														variableName2: undefined,
														parametro1: defaultConstantForType(nextType)
													}
												: {
														variableName2: '',
														parametro1: undefined
													})
										} as BlotClauseBinaryOperator
									})
								}}
							>
								<option value='number'>Número</option>
								<option value='date'>Fecha</option>
								<option disabled={isOrderOperator(expresion.type)} value='string'>
									Cadena de texto
								</option>
								<option disabled={isOrderOperator(expresion.type)} value='boolean'>
									Sí o No
								</option>
							</select>
						</label>

						<label>
							Variable
							<select
								value={expresion.operator1.variableName1}
								onChange={(e) =>
									setExpresion({
										...expresion,
										operator1: {
											...expresion.operator1,
											variableName1: e.target.value
										}
									})
								}
							>
								<option value=''>-- Seleccionar variable --</option>
								{variables
									.filter(
										(v) => v.variableType === expresion.operator1.variableType
									)
									.map((variable) => (
										<option
											key={variable.variableName}
											value={variable.variableName}
										>
											{variable.variableName}
										</option>
									))}
							</select>
						</label>

						<span className='operator-badge'>{expresion.type}</span>

						<label className='checkbox-label'>
							<input
								type='checkbox'
								checked={expresion.operator1.variableName2 === undefined}
								onChange={(e) => {
									const useConstant = e.target.checked
									const vType = expresion.operator1.variableType
									setExpresion({
										...expresion,
										operator1: useConstant
											? ({
													operatorName: expresion.type,
													variableName1: expresion.operator1.variableName1,
													variableName2: undefined,
													parametro1: defaultConstantForType(vType),
													variableType: vType
												} as BlotClauseBinaryOperator)
											: ({
													operatorName: expresion.type,
													variableName1: expresion.operator1.variableName1,
													variableName2: '',
													parametro1: undefined,
													variableType: vType
												} as BlotClauseBinaryOperator)
									})
								}}
							/>
							Comparar con valor constante
						</label>

						{expresion.operator1.variableName2 === undefined ? (
							expresion.operator1.variableType === 'boolean' ? (
								<select
									value={String(Boolean(expresion.operator1.parametro1))}
									onChange={(e) =>
										setExpresion({
											...expresion,
											operator1: {
												...expresion.operator1,
												variableName2: undefined,
												variableType: 'boolean',
												parametro1: e.target.value === 'true'
											}
										})
									}
								>
									<option value='true'>Sí</option>
									<option value='false'>No</option>
								</select>
							) : expresion.operator1.variableType === 'number' ? (
								<input
									type='number'
									step='any'
									value={
										Number.isNaN(Number(expresion.operator1.parametro1))
											? ''
											: String(expresion.operator1.parametro1)
									}
									onChange={(e) =>
										setExpresion({
											...expresion,
											operator1: {
												...expresion.operator1,
												variableName2: undefined,
												variableType: 'number',
												parametro1:
													e.target.value === ''
														? Number.NaN
														: Number(e.target.value)
											}
										})
									}
								/>
							) : expresion.operator1.variableType === 'date' ? (
								<input
									type='date'
									value={String(expresion.operator1.parametro1 ?? '')}
									onChange={(e) =>
										setExpresion({
											...expresion,
											operator1: {
												...expresion.operator1,
												variableName2: undefined,
												variableType: 'date',
												parametro1: e.target.value
											}
										})
									}
								/>
							) : (
								<input
									type='text'
									placeholder='Valor constante'
									value={String(expresion.operator1.parametro1 ?? '')}
									onChange={(e) =>
										setExpresion({
											...expresion,
											operator1: {
												...expresion.operator1,
												variableName2: undefined,
												variableType: 'string',
												parametro1: e.target.value
											}
										})
									}
								/>
							)
						) : (
							<select
								value={expresion.operator1.variableName2 ?? ''}
								onChange={(e) =>
									setExpresion({
										...expresion,
										operator1: {
											...expresion.operator1,
											variableName2: e.target.value,
											parametro1: undefined
										} as BlotClauseBinaryOperator
									})
								}
							>
								<option value=''>-- Seleccionar segunda variable --</option>
								{variables
									.filter(
										(v) =>
											v.variableType === expresion.operator1.variableType &&
											v.variableName !== expresion.operator1.variableName1
									)
									.map((variable) => (
										<option
											key={variable.variableName}
											value={variable.variableName}
										>
											{variable.variableName}
										</option>
									))}
							</select>
						)}
					</div>
				)}
			</div>
		</div>
	)
}
