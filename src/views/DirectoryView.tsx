import { useState, useContext, useEffect } from 'react'
import type { ListActions } from '@/types/view'
import type { Contact } from '@/types/directory'
import DataList from '@/components/DataList'
import RouterContext from '@/RouterContext'
import { db } from '@/db'
import { toDateInputValue, fromDateInputValue } from '@/utils/date'

function createEmptyContact(): Contact {
	return {
		id: -1,
		rut: '',
		gender: 'Mujer',
		full_name: '',
		birthday: new Date(),
		marital_status: 'Soltero/a',
		direction: {
			street: '',
			number: '',
			state: '',
			city: '',
			country: ''
		},
		bank_account: {
			titular: '',
			titular_id: '',
			bank: 'Banco Estado',
			type: 'Cuenta Vista'
		}
	}
}

function normalizeContact(contact: Contact): Contact {
	const empty = createEmptyContact()
	return {
		...empty,
		...contact,
		birthday: contact.birthday instanceof Date ? contact.birthday : new Date(contact.birthday),
		direction: {
			...empty.direction,
			...(contact.direction ?? {})
		},
		bank_account: {
			...empty.bank_account,
			...(contact.bank_account ?? {})
		}
	}
}

function DirectoryView() {
	const { actionParam, action, navigate, setConfirmation } = useContext(RouterContext)
	const [error, setError] = useState('')
	const [tempContact, setTempContact] = useState<Contact>(createEmptyContact)

	function updateContact(updater: (prev: Contact) => Contact) {
		setTempContact((prev) => updater(prev))
		setConfirmation(true)
	}

	function handleCreate() {
		setError('')
		setTempContact(createEmptyContact())
		setConfirmation(false)
		navigate('directory', 'Create', -1)
	}

	async function handleSave(e: React.FormEvent) {
		e.preventDefault()
		setError('')

		if (!tempContact.full_name.trim() || !tempContact.rut.trim()) {
			setError('El nombre completo y el RUT son obligatorios.')
			return
		}

		try {
			if (tempContact.id === -1) {
				const newContact: Omit<Contact, 'id'> = {
					rut: tempContact.rut.trim(),
					gender: tempContact.gender,
					full_name: tempContact.full_name.trim(),
					birthday: tempContact.birthday,
					marital_status: tempContact.marital_status,
					direction: tempContact.direction,
					bank_account: tempContact.bank_account
				}
				await db.directory.add(newContact as Contact)
			} else {
				await db.directory.put({
					...tempContact,
					rut: tempContact.rut.trim(),
					full_name: tempContact.full_name.trim()
				})
			}

			setTempContact(createEmptyContact())
			setConfirmation(false)
			navigate('directory', 'View', -1)
		} catch (err) {
			setError(String(err))
		}
	}

	useEffect(() => {
		if (actionParam === -1) {
			return
		}

		if (action === 'Edit') {
			db.directory
				.get(actionParam)
				.then((contact) => {
					setTempContact(contact ? normalizeContact(contact) : createEmptyContact())
					setConfirmation(false)
				})
				.catch((err) => setError(String(err)))
		} else if (action === 'Delete') {
			const confirmed = confirm('¿Está seguro que quiere eliminar el contacto?')
			if (!confirmed) {
				navigate('directory', 'View', -1)
				return
			}

			db.directory
				.delete(actionParam)
				.then(() => {
					setConfirmation(false)
					navigate('directory', 'View', -1)
				})
				.catch((err) => setError(String(err)))
		}
	}, [action, actionParam, navigate, setConfirmation])

	return (
		<div className='two-col-layout'>
			<div className='col-panel'>
				<h1>Directorio</h1>

				{error && <p className='error-text'>{error}</p>}

				<button type='button' onClick={handleCreate}>
					Crear nuevo contacto
				</button>

				<DataList
					store='directory'
					actions={
						{
							Editar: { view: 'directory', action: 'Edit' },
							Eliminar: { view: 'directory', action: 'Delete' }
						} as ListActions
					}
				/>
			</div>

			<div className='col-panel'>
				{action !== 'Edit' && action !== 'Create' ? (
					<h2>Selecciona un contacto o crea uno</h2>
				) : (
					<form className='stacked-form' onSubmit={handleSave}>
						<h2>{action === 'Edit' ? 'Editar contacto' : 'Nuevo contacto'}</h2>

						<label>
							Nombre completo
							<input
								placeholder='Nombre del contacto'
								value={tempContact.full_name}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										full_name: e.target.value
									}))
								}
								required
							/>
						</label>

						<label>
							RUT
							<input
								placeholder='12.345.678-9'
								value={tempContact.rut}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										rut: e.target.value
									}))
								}
								required
							/>
						</label>

						<label>
							Fecha de nacimiento
							<input
								type='date'
								value={toDateInputValue(tempContact.birthday)}
								onChange={(e) => {
									const parsed = fromDateInputValue(e.target.value)
									if (!Number.isNaN(parsed.getTime())) {
										updateContact((prev) => ({
											...prev,
											birthday: parsed
										}))
									}
								}}
							/>
						</label>

						<label>
							Género
							<select
								value={tempContact.gender}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										gender: e.target.value as Contact['gender']
									}))
								}
							>
								<option value='Hombre'>Hombre</option>
								<option value='Mujer'>Mujer</option>
							</select>
						</label>

						<label>
							Estado civil
							<select
								value={tempContact.marital_status}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										marital_status: e.target.value as Contact['marital_status']
									}))
								}
							>
								<option value='Casado/a'>Casado/a</option>
								<option value='Soltero/a'>Soltero/a</option>
								<option value='Conviviente'>Conviviente</option>
								<option value='Divorciado/a'>Divorciado/a</option>
								<option value='Viudo/a'>Viudo/a</option>
							</select>
						</label>

						<fieldset className='form-group'>
							<legend>Dirección</legend>
							<input
								placeholder='Calle'
								value={tempContact.direction.street}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										direction: {
											...prev.direction,
											street: e.target.value
										}
									}))
								}
							/>
							<input
								placeholder='Número'
								value={tempContact.direction.number}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										direction: {
											...prev.direction,
											number: e.target.value
										}
									}))
								}
							/>
							<input
								placeholder='Comuna'
								value={tempContact.direction.state}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										direction: {
											...prev.direction,
											state: e.target.value
										}
									}))
								}
							/>
							<input
								placeholder='Ciudad'
								value={tempContact.direction.city}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										direction: {
											...prev.direction,
											city: e.target.value
										}
									}))
								}
							/>
							<input
								placeholder='País'
								value={tempContact.direction.country}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										direction: {
											...prev.direction,
											country: e.target.value
										}
									}))
								}
							/>
						</fieldset>

						<fieldset className='form-group'>
							<legend>Cuenta bancaria</legend>
							<input
								placeholder='Titular de la cuenta'
								value={tempContact.bank_account.titular}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										bank_account: {
											...prev.bank_account,
											titular: e.target.value
										}
									}))
								}
							/>
							<input
								placeholder='RUT del titular'
								value={tempContact.bank_account.titular_id}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										bank_account: {
											...prev.bank_account,
											titular_id: e.target.value
										}
									}))
								}
							/>
							<select
								value={tempContact.bank_account.bank}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										bank_account: {
											...prev.bank_account,
											bank: e.target.value as Contact['bank_account']['bank']
										}
									}))
								}
							>
								<option value='Banco Estado'>Banco Estado</option>
								<option value='Banco de Chile / Edwards'>Banco de Chile / Edwards</option>
								<option value='Banco de Crédito e Inversiones (BCI)'>
									Banco de Crédito e Inversiones (BCI)
								</option>
								<option value='Banco Bice'>Banco Bice</option>
								<option value='HSBC Bank'>HSBC Bank</option>
								<option value='Banco Santander'>Banco Santander</option>
								<option value='Itaú / Corpbanca'>Itaú / Corpbanca</option>
								<option value='Banco Security'>Banco Security</option>
								<option value='Scotiabank'>Scotiabank</option>
								<option value='Scotiabank Azul (Ex BBVA)'>Scotiabank Azul (Ex BBVA)</option>
								<option value='Banco Falabella'>Banco Falabella</option>
								<option value='Banco Ripley'>Banco Ripley</option>
								<option value='Banco Consorcio'>Banco Consorcio</option>
								<option value='Banco BTG Pactual Chile'>Banco BTG Pactual Chile</option>
								<option value='Banco Internacional'>Banco Internacional</option>
								<option value='Banco Do Brasil'>Banco Do Brasil</option>
								<option value='JP Morgan Chase Bank'>JP Morgan Chase Bank</option>
								<option value='Banco de la Nación Argentina'>
									Banco de la Nación Argentina
								</option>
								<option value='MUFG Bank (Ex The Bank of Tokyo)'>
									MUFG Bank (Ex The Bank of Tokyo)
								</option>
								<option value='China Construction Bank'>China Construction Bank</option>
								<option value='Bank of China'>Bank of China</option>
							</select>
							<select
								value={tempContact.bank_account.type}
								onChange={(e) =>
									updateContact((prev) => ({
										...prev,
										bank_account: {
											...prev.bank_account,
											type: e.target.value as Contact['bank_account']['type']
										}
									}))
								}
							>
								<option value='Cuenta corriente'>Cuenta corriente</option>
								<option value='Cuenta Vista'>Cuenta Vista</option>
							</select>
						</fieldset>

						<div className='button-row'>
							<button type='submit'>Guardar</button>
							<button
								type='button'
								onClick={() => navigate('directory', 'View', -1)}
							>
								Cancelar
							</button>
						</div>
					</form>
				)}
			</div>
		</div>
	)
}

export default DirectoryView
