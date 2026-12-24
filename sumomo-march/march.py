#!/usr/bin/env python3
"""Plays march.mp3, an original slow procession march composed by Sumomo, with a General MIDI sound font."""
import ctypes
import subprocess
from pathlib import Path

RATE = 44100
BEAT = 60 / 72
FONT = b'/usr/share/sounds/sf2/TimGM6mb.sf2'
CLARINET, FLUTE, SAX, TRUMPET, TROMBONE, TUBA, HORN = 71, 73, 65, 56, 57, 58, 60
KICK, SNARE, CRASH = 36, 38, 49
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

THEME = [
	('Cm', 'G4 1.5, Ab4 .5, G4 1, Eb4 1'), ('Fm', 'F4 1.5, G4 .5, Ab4 2'), ('G7', 'G4 1.5, F4 .5, D4 1, B3 1'), ('Cm', 'Eb4 1, D4 .5, Eb4 .5, C4 2'),
	('Ab', 'C5 1.5, Bb4 .5, Ab4 1, Eb4 1'), ('Fm', 'Ab4 1, C5 1, F5 2'), ('G7', 'Eb5 .5, D5 1, C5 .5, B4 1, D5 1'), ('Cm', 'C5 3, - 1'),
]
TRIO = [
	('Eb', 'G4 1, Bb4 1, Eb5 2'), ('Bb7', 'D5 1.5, C5 .5, Bb4 2'), ('Cm', 'C5 1.5, D5 .5, Eb5 1, G5 1'), ('Gm', 'F5 1, Eb5 .5, D5 .5, Bb4 2'),
	('Ab', 'C5 1.5, Eb5 .5, Ab5 2'), ('Eb', 'G5 1.5, F5 .5, Eb5 2'), ('Bb7', 'F5 1, Eb5 .5, D5 .5, C5 1, D5 1'), ('Eb', 'Eb5 3, - 1'),
]
ANSWER = [
	'- .5, G3 .5, Bb3 .5, Eb4 .5, G4 1.5, F4 .5', '- .5, F3 .5, Bb3 .5, D4 .5, F4 1, Ab4 1', '- .5, G3 .5, C4 .5, Eb4 .5, G4 1.5, Eb4 .5', '- .5, G3 .5, Bb3 .5, D4 .5, G4 1, F4 1',
	'- .5, Ab3 .5, C4 .5, Eb4 .5, Ab4 1, G4 .5, F4 .5', '- .5, G3 .5, Bb3 .5, Eb4 .5, G4 1, Bb3 1', '- .5, F3 .5, Ab3 .5, Bb3 .5, D4 1, Ab4 1', 'G4 1, F4 .5, Eb4 .5, Eb4 1, - 1',
]
CHORDS = {'Cm': ('C', (0, 3, 7)), 'Fm': ('F', (0, 3, 7)), 'Gm': ('G', (0, 3, 7)), 'G7': ('G', (0, 4, 10)), 'Ab': ('Ab', (0, 4, 7)), 'Eb': ('Eb', (0, 4, 7)), 'Bb7': ('Bb', (0, 4, 10))}
events = []


def main():
	for channel, (program, pan) in enumerate([(CLARINET, 40), (FLUTE, 85), (SAX, 50), (TRUMPET, 78), (TROMBONE, 90), (TUBA, 60), (HORN, 30)]):
		events.append((0, 0, 'program', channel, program, pan))
	drums(0, 2, 58)
	for bar, chord in enumerate(('Cm', 'G7')):
		accompany(2 + bar, chord, 62)
		drums(2 + bar, 1, 60)
	section(4, THEME, {0: 84, 2: 70, 6: 66}, 62, 60)
	section(12, TRIO, {0: 78, 1: 60}, 56, 48)
	section(20, TRIO, {3: 100, 0: 84, 1: 78, 2: 80}, 82, 88)
	for bar, line in enumerate(ANSWER):
		melody(20 + bar, line, 4, 88)
	for bar in (20, 24, 28):
		hit(bar * 4, CRASH, 74)
	for channel, note in ((0, 'G5'), (1, 'Eb6'), (3, 'Eb5'), (2, 'Bb4'), (4, 'G3'), (4, 'Bb3'), (5, 'Eb2'), (6, 'Eb4')):
		sound(112, 3.5, channel, number(note), 92)
	hit(112, KICK, 100)
	record()


def section(start, bars, voices, volume, beat):
	for index, (chord, line) in enumerate(bars):
		for channel, loudness in voices.items():
			melody(start + index, line, channel, loudness, 12 if channel == 1 else 0)
		accompany(start + index, chord, volume)
		drums(start + index, 1, beat)


def melody(bar, line, channel, volume, shift=0):
	beat = bar * 4
	for item in line.split(', '):
		note, length = item.split()
		if note != '-':
			sound(beat, float(length) * .97, channel, number(note) + shift, volume)
		beat += float(length)


def accompany(bar, chord, volume):
	root, steps = CHORDS[chord]
	low = number(root + '2')
	low -= 12 if low > 43 else 0
	sound(bar * 4, .9, 5, low, volume + 14)
	sound(bar * 4 + 2, .9, 5, low + 7 if low < 40 else low - 5, volume + 8)
	for beat in (1, 3):
		for step in steps:
			note = number(root + '3') + step
			sound(bar * 4 + beat, .55, 6, note if note < 64 else note - 12, volume - 6)


def drums(start, bars, volume):
	for bar in range(start, start + bars):
		for beat in (0, 2):
			hit(bar * 4 + beat, KICK, volume + 14)
		for beat, accent in ((0, 0), (1, -8), (1.5, -20), (1.75, -20), (2, 0), (3, -8), (3.25, -24), (3.5, -20), (3.75, -16)):
			hit(bar * 4 + beat, SNARE, max(12, volume - 12 + accent))


def hit(beat, drum, volume):
	sound(beat, .4, 9, drum, volume)


def sound(beat, length, channel, note, volume):
	events.append((beat * BEAT, 1, 'on', channel, note, volume))
	events.append(((beat + length) * BEAT, 0, 'off', channel, note, 0))


def number(note):
	return 12 * (int(note[-1]) + 1) + NAMES[note[0]] - note.count('b')


def record():
	fluid = ctypes.CDLL('libfluidsynth.so.3')
	for name in ('new_fluid_settings', 'new_fluid_synth'):
		getattr(fluid, name).restype = ctypes.c_void_p
	settings = ctypes.c_void_p(fluid.new_fluid_settings())
	fluid.fluid_settings_setnum(settings, b'synth.sample-rate', ctypes.c_double(RATE))
	fluid.fluid_settings_setnum(settings, b'synth.gain', ctypes.c_double(.55))
	synth = ctypes.c_void_p(fluid.new_fluid_synth(settings))
	fluid.fluid_synth_sfload(synth, FONT, 1)
	output = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2', '-ar', str(RATE), '-b:a', '96k', str(Path(__file__).with_name('march.mp3'))], stdin=subprocess.PIPE)
	position = 0
	for moment, _, kind, channel, first, second in sorted(events) + [(118 * BEAT, 0, 'end', 0, 0, 0)]:
		frames = int(moment * RATE) - position
		if frames:
			buffer = (ctypes.c_int16 * (frames * 2))()
			fluid.fluid_synth_write_s16(synth, frames, buffer, 0, 2, buffer, 1, 2)
			output.stdin.write(bytes(buffer))
			position += frames
		if kind == 'program':
			fluid.fluid_synth_program_change(synth, channel, first)
			fluid.fluid_synth_cc(synth, channel, 10, second)
			fluid.fluid_synth_cc(synth, channel, 91, 60)
		elif kind == 'on':
			fluid.fluid_synth_noteon(synth, channel, first, second)
		elif kind == 'off':
			fluid.fluid_synth_noteoff(synth, channel, first)
	output.stdin.close()
	output.wait()


main()
