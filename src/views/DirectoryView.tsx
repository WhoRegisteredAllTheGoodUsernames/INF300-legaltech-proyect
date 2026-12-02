import type { ListActions } from '@/types/view'
import type { Contact } from '@/types/directory'
import DataList from '@/components/DataList'
import RouterContext from '@/RouterContext'
import { useState, useContext, useEffect } from 'react'
import { db } from '@/db'

const toDateInputValue = (date: Date) => {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

const fromDateInputValue = (value: string) => {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

const tempContactDefaultValue: Contact = {
	id: -1,
	rut: '',
	gender: 'Mujer' as Contact['gender'],
	full_name: '',
	birthday: new Date(),
	marital_status: 'Soltero/a' as Contact['marital_status'],
	direction: {} as Contact['direction'],
	bank_account: {} as Contact['bank_account']
}

function DirectoryView() {
	const { actionParam, action, handleActionChange } = useContext(RouterContext)
	const [error, setError] = useState('')
	const [tempContact, setTempContact] = useState<Contact>(tempContactDefaultValue)
	const [save, setSave] = useState(false)

	console.log(action)

	function handleCreate() {
		setTempContact(tempContactDefaultValue)
	}

	useEffect(() => {
		if (!tempContact || !save) {
			return
		}

		const {id: _placeholder, ...newContact} = tempContact

		db.directory.put(tempContact.id == -1 ? newContact : tempContact)
			.catch((error) => setError(String(error)))
			.then(() => {
				setTempContact(tempContactDefaultValue)
				setSave(false)
				handleActionChange('directory', 'View', -1)
			})
	}, [save, tempContact, handleActionChange])



	useEffect(() => {
		if (actionParam == -1) {
			return
		}

		switch (action) {
			case 'Edit': {
				db.directory.get(actionParam)
					.then((contact) => setTempContact(contact ?? tempContactDefaultValue))
			}
			break
			case 'Delete': {
				const confirmation = confirm('¿Está seguro que quiere eliminar el contacto?')

				if (!confirmation) {
					handleActionChange('directory', 'View', -1)
					return
				}

				db.directory.delete(actionParam)
					.catch((error) => setError(String(error)))
					.then(() => handleActionChange('directory', 'View', -1))
			}
			break
		}

	}, [action, actionParam, handleActionChange])

	//console.log(tempContact)
	return (
		<>
		<div style={{ display: 'flex' }}>
			<p><b>{error}</b></p>

			<div style={{ flex: '50%' }}>
				<h1>Directorio</h1>
				
				<button onClick={() => {handleActionChange('directory', 'Create', -1); handleCreate()}}>Crear nuevo contacto</button>

				<DataList
					store='directory'
					actions={{
						'Editar': {'view': 'directory', 'action': 'Edit'},
						'Eliminar': {'view': 'directory', 'action': 'Delete'}
					} as ListActions}
				/>
			</div>
			<div style={{ flex: '50%' }}>
			{action != 'Edit' && action != 'Create' ? (
				<h2>Selecciona un contacto o crea uno</h2>
			) : (
				<>
				<input
					placeholder='Nombre del contacto'
					value={tempContact?.full_name ?? ''}
					onChange={(e) => setTempContact({
						...tempContact,
						id: tempContact.id,
						full_name: e.target.value,
					})}
				/>
				<input
					placeholder='Rut del contacto'
					value={tempContact?.rut ?? ''}
					onChange={(e) => setTempContact({
						...tempContact,
						rut: e.target.value,
					})}
				/>
				<input
					type='date'
					value={toDateInputValue(tempContact.birthday ?? new Date())}
					onChange={(e) => setTempContact({
						...tempContact,
						birthday: fromDateInputValue(e.target.value),
					})}
				/>
				<select
					value={tempContact?.gender ?? 'Mujer'}
					onChange={(e) => setTempContact({
						...tempContact,
						gender: e.target.value as Contact['gender'],
					})}
				>
					<option value='Hombre'>Hombre</option>
					<option value='Mujer'>Mujer</option>
				</select>
				<select
					value={tempContact?.marital_status ?? 'Soltero/a'}
					onChange={(e) => setTempContact({
						...tempContact,
						marital_status: e.target.value as Contact['marital_status'],
					})}
				>
					<option value='Casado/a'>Casado/a</option>
					<option value='Soltero/a'>Soltero/a</option>
					<option value='Conviviente'>Conviviente</option>
					<option value='Divorciado/a'>Divorciado/a</option>
					<option value='Viudo/a'>Viudo/a</option>
				</select>
				<div>
					<input
						placeholder='Calle de la dirección'
						value={tempContact.direction.street ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							direction: {
								...tempContact.direction,
								street: e.target.value
							}})}
					/>
					<input
						placeholder='Número de la dirección'
						value={tempContact.direction.number ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							direction: {
								...tempContact.direction,
								number: e.target.value
							}})}
					/>
					<input
						placeholder='Comuna de la dirección'
						value={tempContact.direction.state ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							direction: {
								...tempContact.direction,
								state: e.target.value
							}})}
					/>
					<input
						placeholder='Ciudad de la dirección'
						value={tempContact.direction.city ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							direction: {
								...tempContact.direction,
								city: e.target.value
							}})}
					/>
					<input
						placeholder='País de la dirección'
						value={tempContact.direction.country ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							direction: {
								...tempContact.direction,
								country: e.target.value
							}})}
					/>
				</div>
				<div>
				{
// export type BankAccount = {
// 	titular: string,
// 	titular_id: string,
// 	bank: Bank,
// 	type: BankAccountType
// }
				}
					<input
						placeholder='Titular de la cuenta bancaria'
						value={tempContact.bank_account.titular ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							bank_account: {
								...tempContact.bank_account,
								titular: e.target.value
							}})}
					/>
					<input
						placeholder='Rut del titular de la cuenta bancaria'
						value={tempContact.bank_account.titular_id ?? ''}
						onChange={(e) => setTempContact({
							...tempContact,
							bank_account: {
								...tempContact.bank_account,
								titular_id: e.target.value
							}})}
					/>
					<select
						value={tempContact.bank_account.bank ?? 'Banco Estado'}
						onChange={(e) => setTempContact({
							...tempContact,
							bank_account: {
								...tempContact.bank_account,
								bank: e.target.value as Contact['bank_account']['bank']
							}})}
					>
						<option value='Banco Estado'>Banco Estado</option>
						<option value='Banco de Chile / Edwards'>Banco de Chile / Edwards</option>
						<option value='Banco de Crédito e Inversiones (BCI)'>Banco de Crédito e Inversiones (BCI)</option>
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
						<option value='Banco de la Nación Argentina'>Banco de la Nación Argentina</option>
						<option value='MUFG Bank (Ex The Bank of Tokyo)'>MUFG Bank (Ex The Bank of Tokyo)</option>
						<option value='China Construction Bank'>China Construction Bank</option>
						<option value='Bank of China'>Bank of China</option>
					</select>
					<select
						value={tempContact.bank_account.type ?? 'Cuenta Vista'}
						onChange={(e) => setTempContact({
							...tempContact,
							bank_account: {
								...tempContact.bank_account,
								type: e.target.value as Contact['bank_account']['type']
							}})}
					>
						<option value='Cuenta corriente'>Cuenta corriente</option>
						<option value='Cuenta Vista'>Cuenta Vista</option>
					</select>
				</div>
				<button onClick={() => setSave(true)}>Guardar</button>
				</>
			)}
			</div>
		</div>
		</>
	)
}

export default DirectoryView
