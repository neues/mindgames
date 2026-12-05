SELECT word_guessed, evaluation_result
FROM gmlw_guesses
WHERE game_session_id = $1
ORDER BY guess_number ASC