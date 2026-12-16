"""Depuis la racine du dépôt : python scripts/voix.py chemin/vers/les/modeles"""
from pathlib import Path
import io, wave, json, subprocess, sys
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
out = Path("audio")
out.mkdir(exist_ok=True)
prompts = [f"{i}." for i in range(101)] + ["Bravo !","Très bien !","Super !","Parfait !","Bien joué !","Félicitations !"]
groups = [*range(100,1000,100), *range(1000,10001,1000)]
prompts += [f"{i}." for i in groups] + [f"{i}," for i in groups[:-1]]
for name,quality in [('siwis','medium'),('tom','medium')]:
    voice = PiperVoice.load(str(Path(sys.argv[1])/f'fr_FR-{name}-{quality}.onnx'))
    index = []
    for i,text in enumerate(prompts):
        part = i//18 if i < 107 else 6 + (i-107)//13
        if i==0 or index[-1][0]!=part:
            bank = bytearray()
        buf = io.BytesIO()
        with wave.open(buf,'wb') as wav:
            voice.synthesize_wav(text,wav,SynthesisConfig(length_scale=1.12,noise_scale=.45,noise_w_scale=.43))
        buf.seek(0)
        with wave.open(buf,'rb') as wav:
            rate = wav.getframerate()
            data = np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2').astype(float)
        active = np.where(abs(data)>180)[0]
        data = data[max(0,active[0]-rate//10):active[-1]+rate//6]
        data = np.pad(data,(rate//17,rate//9))
        data *= min(28500/np.max(abs(data)),3500/np.sqrt(np.mean(data**2)))
        mp3 = subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(rate),'-ac','1','-i','-','-ar','22050','-b:a','64k','-f','mp3','-'],input=data.astype('<i2').tobytes(),stdout=subprocess.PIPE,check=True).stdout
        index.append([part,len(bank),len(mp3)])
        bank.extend(mp3)
        print(name,i,round(len(data)/rate,2),''.join(voice.phonemize(text)[0]),flush=True)
        if (i<107 and i%18==17) or i==106 or (i>=107 and (i-107)%13==12) or i==len(prompts)-1:
            (out/f"{name}-{part}.bin").write_bytes(bank)
    (out/f"{name}.json").write_text(json.dumps(index))
