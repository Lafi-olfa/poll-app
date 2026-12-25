import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { PollTemplate, UserProfile } from '../../types'
import { avatarSeeds } from '../../utils/polls'
import { Avatar, Modal } from '../ui'

interface CreatePollModalProps {
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  templates: PollTemplate[]
}

interface AccountModalProps {
  user: UserProfile
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>
}

export function CreatePollModal({ onClose, onSubmit, templates }: CreatePollModalProps) {
  const [options, setOptions] = useState<string[]>(['', ''])
  const [templateIndex, setTemplateIndex] = useState('')
  const [title, setTitle] = useState('')
  const [question, setQuestion] = useState('')
  const [category, setCategory] = useState('')
  const [multiSelect, setMultiSelect] = useState(false)

  function chooseTemplate(event: ChangeEvent<HTMLSelectElement>): void {
    const value = event.target.value
    setTemplateIndex(value)
    if (!value) {
      setTitle('')
      setQuestion('')
      setCategory('')
      setOptions(['', ''])
      setMultiSelect(false)
      return
    }
    const template = templates[Number(value)]
    setTitle(template.title)
    setQuestion(template.question)
    setCategory(template.category)
    setOptions([...template.options])
    setMultiSelect(template.multiSelect)
  }

  return (
    <Modal title="Start a friendly debate" onClose={onClose} wide>
      <form className="app-form" onSubmit={onSubmit}>
        <label className="field-label" htmlFor="poll-template">Start with a template</label><select className="text-input select-input" id="poll-template" value={templateIndex} onChange={chooseTemplate}><option value="">Blank poll</option>{templates.map((template, index) => <option value={index} key={template.name}>{template.name}</option>)}</select>
        <label className="field-label" htmlFor="poll-title">Poll title</label><input className="text-input" id="poll-title" name="title" maxLength={60} required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Friday movie night" />
        <label className="field-label" htmlFor="poll-question">What are we deciding?</label><input className="text-input" id="poll-question" name="question" maxLength={120} required value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="e.g. What should we watch this Friday?" />
        <label className="field-label" htmlFor="poll-category">Group or category <span>(optional)</span></label><input className="text-input" id="poll-category" name="category" maxLength={24} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="e.g. FRIENDS" />
        <div className="field-label options-label">Your options <span>2–10 choices</span></div>
        <div className="option-fields">{options.map((option, index) => <div className="option-field-row" key={index}><span>{String(index + 1).padStart(2, '0')}</span><input className="text-input" name="option" maxLength={70} required value={option} onChange={(event) => setOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder={`Option ${index + 1}`} />{options.length > 2 && <button className="remove-option" type="button" aria-label={`Remove option ${index + 1}`} onClick={() => setOptions((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button>}</div>)}</div>
        {options.length < 10 && <button className="text-button add-option" type="button" onClick={() => setOptions((current) => [...current, ''])}>+ Add another option</button>}
        <label className="field-label" htmlFor="closes-in">Voting closes</label><select className="text-input select-input" id="closes-in" name="closesIn" defaultValue="48"><option value="6">In 6 hours</option><option value="24">In 24 hours</option><option value="48">In 2 days</option><option value="168">In 1 week</option></select>
        <label className="checkbox-row"><input type="checkbox" name="multiSelect" checked={multiSelect} onChange={(event) => setMultiSelect(event.target.checked)} /><span><strong>Let voters pick more than one</strong><small>Useful when you’re finding a time or collecting favorites.</small></span></label>
        <div className="modal-actions"><button className="button button-outline" type="button" onClick={onClose}>Not yet</button><button className="button button-primary" type="submit">Create poll <span aria-hidden="true">→</span></button></div>
      </form>
    </Modal>
  )
}

export function AccountModal({ user, onClose, onSubmit }: AccountModalProps) {
  const [avatarSeed, setAvatarSeed] = useState(user.avatarSeed || avatarSeeds[0])

  return (
    <Modal title={user.guest ? 'Make this space yours' : 'Your account'} onClose={onClose}>
      <p className="modal-intro">This demo keeps your profile on this device. Poll links stay open for friends to vote without signing in.</p>
      <form className="app-form" onSubmit={onSubmit}>
        <label className="field-label" htmlFor="account-name">Your name</label><input className="text-input" id="account-name" name="name" required maxLength={32} defaultValue={user.name} placeholder="Jamie Davis" />
        <label className="field-label" htmlFor="account-email">Email address</label><input className="text-input" id="account-email" name="email" type="email" required defaultValue={user.email} placeholder="you@example.com" />
        <fieldset className="avatar-picker account-avatar-picker"><legend>Save your avatar for future votes</legend><div>{avatarSeeds.map((seed) => <button className={`avatar-choice${avatarSeed === seed ? ' selected' : ''}`} type="button" key={seed} aria-label={`Choose ${seed} avatar`} aria-pressed={avatarSeed === seed} onClick={() => setAvatarSeed(seed)}><Avatar seed={seed} size="large" /></button>)}</div></fieldset>
        <input type="hidden" name="avatarSeed" value={avatarSeed} />
        <div className="modal-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">Save profile</button></div>
      </form>
    </Modal>
  )
}
