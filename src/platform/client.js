"use client";

import React from 'react';
import clsx from "clsx";
import DataProviderExtensions from "../framework/DataProviderExtensions";
import { useField, useData } from "../framework/DataProviderGeneric";
import { useIterationField } from "../framework/Iterator";
import { getWord, isValidWord } from "../data";
const MAX_GUESSES = 6;
const WORD_LENGTH = 5;

export function WordGameExtensions({ children }) {
	return (
		<DataProviderExtensions
      derivedFields={{
        scoredGuesses: (data) =>
          data.guesses.map(guess =>
            scoreGuess(guess, data.answer)
          ),
        status: (data) => {
          if (data.answer === null) {
            return "new";
          }
          if (data.guesses.includes(data.answer)) {
            return "won";
          }
          if (data.guesses.length >= MAX_GUESSES) {
            return "lost";
          }
          return "running";
        },
      }}
      fieldInterceptors={{
        draftGuess: (value) =>
          value
            .toUpperCase()
            .replace(/[^A-Z]/g, "")
            .slice(0, WORD_LENGTH),
      }}
    >
      {children}
    </DataProviderExtensions>
	)
}

export function BoardExtensions({ children }) {
  const scoredGuesses = useData("scoredGuesses");

  return (
    <DataProviderExtensions
      derivedFields={{
        board: (data) => {
          const board = [...scoredGuesses];

          if (
            board.length < MAX_GUESSES &&
            data.draftGuess.length > 0
          ) {
            const draftRow = [];

            for (let i = 0; i < WORD_LENGTH; i++) {
              draftRow.push({
                letter: data.draftGuess[i] ?? null,
                status: null,
              });
            }

            board.push(draftRow);
          }

          const remainingRows =
            MAX_GUESSES -
            board.length;

          for (let i = 0; i < remainingRows; i++) {
            board.push(
              Array.from(
                { length: WORD_LENGTH },
                () => ({
                  letter: null,
                  status: null,
                })
              )
            );
          }

          return board;
        },
      }}
    >
      {children}
    </DataProviderExtensions>
  );
}

export function KeyboardExtensions({ children }) {
  const scoredGuesses = useData("scoredGuesses");

  return (
    <DataProviderExtensions
      derivedFields={{
        keyboard: () => {
          const rank = {
            unused: 0,
            absent: 1,
            present: 2,
            correct: 3,
          };

          const letterStatuses = {};

          for (const guess of scoredGuesses) {
            for (const cell of guess) {
              const current =
                letterStatuses[cell.letter] ?? "unused";

              if (rank[cell.status] > rank[current]) {
                letterStatuses[cell.letter] = cell.status;
              }
            }
          }

          return [
            [
              "Q", "W", "E", "R", "T",
              "Y", "U", "I", "O", "P",
            ],
            [
              "A", "S", "D", "F", "G",
              "H", "J", "K", "L",
            ],
            [
              "Enter",
              "Z", "X", "C", "V", "B", "N", "M",
              "Backspace",
            ],
          ].map(row =>
            row.map(key => {
              if (key === "Enter") {
                return {
                  type: "enter",
                  label: "Enter",
                  key: "Enter",
                };
              }

              if (key === "Backspace") {
                return {
                  type: "backspace",
                  label: "⌫",
                  key: "Backspace",
                };
              }

              return {
                type: "letter",
                label: key,
                key,
                status: letterStatuses[key] ?? "unused",
              };
            })
          );
        },
      }}
    >
      {children}
    </DataProviderExtensions>
  );
}

export function Key({ className }) {
  const [key] = useIterationField();

  return (
    <button
      className={clsx(className, key.status)}
      data-status={key.status}
      data-type={key.type}
      onClick={() => {
        window.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: key.key,
          })
        );
      }}
    >
      {key.label}
    </button>
  );
}

export function InitialiseGame({
  statusField,
  answerField,
}) {
  const status = useData(statusField);
  const [, setAnswer] = useField(answerField);

  React.useEffect(() => {
    if (status !== "new") {
      return;
    }

    setAnswer(getWord());
  }, [
    status,
    setAnswer,
  ]);

  return null;
}

function scoreGuess(guess, answer) {
  guess = guess.toUpperCase();
  answer = answer.toUpperCase();

  const result = Array.from(guess, letter => ({
    letter,
    status: "absent",
  }));

  const remaining = {};

  for (const letter of answer) {
    remaining[letter] = (remaining[letter] ?? 0) + 1;
  }

  // First pass: exact matches.
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i].status = "correct";
      remaining[guess[i]]--;
    }
  }

  // Second pass: present elsewhere.
  for (let i = 0; i < 5; i++) {
    if (result[i].status === "correct") {
      continue;
    }

    const letter = guess[i];

    if ((remaining[letter] ?? 0) > 0) {
      result[i].status = "present";
      remaining[letter]--;
    }
  }

  return result;
}

export function Cell({ className }) {
  const [cell, _] = useIterationField();

  return (
    <div className={clsx(className, cell.status)}>
      {cell.letter}
    </div>
  )
}

export function KeyboardInput({
  draftGuessField,
  statusField,
}) {
  const status = useData(statusField);
  const [draftGuess, setDraftGuess] =
    useField(draftGuessField);

  React.useEffect(() => {
    if (status !== "running") {
      return;
    }

    function handleKeyDown(event) {
      if (event.key === "Backspace") {
        setDraftGuess(draftGuess =>
          draftGuess.slice(0, -1)
        );
        return;
      }

      if (event.key.length === 1) {
        setDraftGuess(draftGuess =>
          draftGuess + event.key
        );
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [status, setDraftGuess]);

  return null;
}

export function SubmitGuess({
  draftGuessField,
  guessesField,
  statusField,
}) {
  const status = useData(statusField);
  const [draftGuess, setDraftGuess] =
    useField(draftGuessField);

  const [, setGuesses] =
    useField(guessesField);

  React.useEffect(() => {
    if (status !== "running") {
      return;
    }

    function handleKeyDown(event) {
      if (event.key !== "Enter") {
        return;
      }

      if (draftGuess.length !== WORD_LENGTH) {
        return;
      }

      if (!isValidWord(draftGuess)) {
        return;
      }

      setGuesses(guesses => [
        ...guesses,
        draftGuess,
      ]);

      setDraftGuess("");
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    status,
    draftGuess,
    setDraftGuess,
    setGuesses,
  ]);

  return null;
}

export function Result({ field, className }) {
  const value = useData(field);

  return <pre className={className}>
  	{`${field}: ${JSON.stringify(value, null, 4)}`}
  </pre>;
}