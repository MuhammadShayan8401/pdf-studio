import { useState } from 'react'

export default function Quiz({ questions, cards }) {
  const [picked, setPicked] = useState({})
  const [checked, setChecked] = useState(false)
  const [flipped, setFlipped] = useState({})
  const score = questions.filter((q, i) => picked[i] === q.answer).length
  return <section>
    {questions.map((q, i) => <fieldset key={i} className="quiz"><legend>{i + 1}. {q.q}</legend>
      {q.options.map(o => <label key={o} className={checked && o === q.answer ? 'right' : checked && o === picked[i] ? 'wrong' : ''}>
        <input type="radio" name={`q${i}`} checked={picked[i] === o} disabled={checked} onChange={() => setPicked({ ...picked, [i]: o })} /> {o}</label>)}
      {checked && <small>Answer: {q.answer}</small>}
    </fieldset>)}
    <div className="bar">
      <button className="go" disabled={checked} onClick={() => setChecked(true)}>Check answers</button>
      <button onClick={() => { setPicked({}); setChecked(false) }}>Try again</button>
      {checked && <strong>{score} of {questions.length} correct</strong>}
    </div>
    {cards.length > 0 && <><h3>Flashcards (click to flip)</h3>
      <div className="thumbs">{cards.map((c, i) => <button key={i} onClick={() => setFlipped({ ...flipped, [i]: !flipped[i] })}>{flipped[i] ? c.back : c.front}</button>)}</div></>}
  </section>
}
