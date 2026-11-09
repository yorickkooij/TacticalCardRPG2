using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Media;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Input;

namespace GameManagement.Sound
{
    public static class SoundManager
    {
        static Song currentMusic;
        static bool fade = true, fadeUp, paused, muted;
        static float normalVolume, volume, fadeTime = 500f, fxVolume;
        static Dictionary<SoundEffectInstance, AudioEmitter> sound3DDictionary = new Dictionary<SoundEffectInstance,AudioEmitter>();
        static List<SoundEffectInstance> effectList = new List<SoundEffectInstance>();
        static AudioEmitter emitter;
        static AudioListener listener = new AudioListener();

        static Dictionary<string, Queue<Song>> playlists = new Dictionary<string,Queue<Song>>();
        public static string CurrentPlaylist;
        static string previousPlaylist = "";

        /// <summary>
        /// Update the soundmanager
        /// </summary>
        /// <param name="gameTime"></param>
        public static void Update(GameTime gameTime)
        {
            if (CurrentPlaylist == null)
                return;
            if (CurrentPlaylist != previousPlaylist)
            {
                PlayNextSong(true);
            }
            previousPlaylist = CurrentPlaylist;

            if (MediaPlayer.State == MediaState.Stopped && playlists[CurrentPlaylist].Count > 0)
            {
                currentMusic = playlists[CurrentPlaylist].Dequeue();
                playlists[CurrentPlaylist].Enqueue(currentMusic);
                MediaPlayer.Play(currentMusic);
            }

            if (fade)
            {
                if (fadeTime > 0)
                {
                    fadeTime -= gameTime.ElapsedGameTime.Milliseconds;
                    if (fadeUp)
                        MediaPlayer.Volume = normalVolume / 500f * (500f - fadeTime);
                    else
                        MediaPlayer.Volume = normalVolume / 500f * fadeTime;
                }
                else
                {
                    if (fadeUp)
                    {
                        MediaPlayer.Volume = normalVolume;
                        fadeUp = false;
                        fade = false;
                    }
                    else
                    {
                        MediaPlayer.Stop();
                        MediaPlayer.Volume = 0f;
                        MediaPlayer.Play(currentMusic);
                        fadeUp = true;
                        fadeTime = 500f;
                    }
                }

                List<SoundEffectInstance> removables = new List<SoundEffectInstance>();
                foreach (SoundEffectInstance instance in effectList)
                {
                    if (instance.State == SoundState.Stopped)
                        removables.Add(instance);
                }
                foreach (SoundEffectInstance instance in removables)
                    effectList.Remove(instance);
            }
            
            //Apply 3d effect for each emitting soundeffect.
            foreach (KeyValuePair<SoundEffectInstance,AudioEmitter> pair in sound3DDictionary)
            {
                pair.Key.Apply3D(listener,pair.Value);
            }
        }

        /// <summary>
        /// Add a song to the playing queue
        /// </summary>
        /// <param name="assetName"></param>
        public static void AddSong(string assetName, string playlist = "default")
        {
            if (!playlists.ContainsKey(playlist))
                playlists.Add(playlist, new Queue<Song>());

            playlists[playlist].Enqueue(GameEnvironment.ResourceManager.getResource<Song>(assetName));
        }

        /// <summary>
        /// Empty the playing queue
        /// </summary>
        public static void ClearSongs(string s = null)
        {
            if (s == null)
            {
                foreach (Queue<Song> q in playlists.Values)
                {
                    q.Clear();
                }
            }
            else
            {
                playlists[s].Clear();
            }
        }

        /// <summary>
        /// Shuffle all songs currently in the queue
        /// </summary>
        public static void ShuffleSongs(string s = null)
        {
            if (s == null)
            {
                s = CurrentPlaylist;
            }
            var shuffle = playlists[s].ToArray();
            for (int i = 1; i < shuffle.Length; i++)
            {
                int pos = GameEnvironment.Random.Next(i + 1);
                var x = shuffle[i];
                shuffle[i] = shuffle[pos];
                shuffle[pos] = x;
            }

            ClearSongs(s);

            foreach (Song song in shuffle)
                playlists[s].Enqueue(song);

            currentMusic = playlists[s].Dequeue();
            MediaPlayer.Play(currentMusic);
            
        }

        /// <summary>
        /// Start playing a song without adding it to the end of the queue
        /// </summary>
        /// <param name="assetName">The location of the song</param>
        /// <param name="fade">Should the volume fade out and in or not</param>
        public static void PlaySong(string assetName, bool willFade = true)
        {
            if (MediaPlayer.State == MediaState.Stopped || MediaPlayer.State == MediaState.Paused || !willFade)
            {
                if (muted)
                    MediaPlayer.Volume = 0;
                MediaPlayer.Play(GameEnvironment.ResourceManager.getResource<Song>(assetName));
            }
            else
            {
                currentMusic = GameEnvironment.ResourceManager.getResource<Song>(assetName);
                if (!muted)
                {
                    fadeTime = 500f;
                    fadeUp = false;
                    fade = true;
                }
                else
                    MediaPlayer.Volume = 0f;
            }
        }

        public static void PlayNextSong(bool willFade = true)
        {
            if (CurrentPlaylist == null)
                return;
            if (currentMusic != null)
                playlists[CurrentPlaylist].Enqueue(currentMusic);
            if (MediaPlayer.State == MediaState.Stopped || MediaPlayer.State == MediaState.Paused || !willFade)
            {
                currentMusic = playlists[CurrentPlaylist].Dequeue();
                MediaPlayer.Play(currentMusic);
            }
            else
            {
                currentMusic = playlists[CurrentPlaylist].Dequeue();
                fadeTime = 500f;
                fadeUp = false;
                fade = true;
            }
        }

        /// <summary>
        /// Play a soundeffect
        /// </summary>
        /// <param name="assetName"></param>
        public static void PlaySound(string assetName, bool randomPitch = false)
        {
            if (!muted)
            {
                SoundEffect effect = GameEnvironment.ResourceManager.getResource<SoundEffect>(assetName);
                SoundEffectInstance instance = effect.CreateInstance();
                instance.Volume = fxVolume;
                if (randomPitch)
                    instance.Pitch = (float)GameEnvironment.Random.NextDouble();
                instance.Play();
                effectList.Add(instance);
            }
        }

        /// <summary>
        /// Play a soundeffect in 3D!
        /// </summary>
        /// <param name="assetName">the location of the soundeffect</param>
        /// <param name="listener">the audiolistener (probably at the location of the player)</param>
        /// <param name="pos">the position of the soundeffect</param>
        public static void Play3DSound(string assetName, Vector2 pos, bool looping = false, float volume = 1f)
        {
            if (!(!looping && muted))
            {
                emitter = new AudioEmitter();
                emitter.Position = new Vector3(pos.X / 100, 0, pos.Y / 100);
                Stream soundFile = TitleContainer.OpenStream(assetName);
                SoundEffect soundEffect = SoundEffect.FromStream(soundFile);
                SoundEffectInstance soundEffectInstance = soundEffect.CreateInstance();
                soundEffectInstance.IsLooped = looping;
                soundEffectInstance.Apply3D(listener, emitter);
                if (!muted)
                    soundEffectInstance.Volume = fxVolume;
                else
                    soundEffectInstance.Volume = 0f;
                soundEffectInstance.Play();
                if (soundEffectInstance.IsLooped)
                {
                    sound3DDictionary.Add(soundEffectInstance, emitter);
                }
            }
        }

        /// <summary>
        /// Get or set the position of the audiolistener
        /// </summary>
        public static Vector2 ListenerPosition
        {
            get { return new Vector2(listener.Position.X,listener.Position.Z); }
            set { listener.Position = new Vector3(value.X/100,0,value.Y/100); }
        }

        /// <summary>
        /// Pause the currently playing song.
        /// </summary>
        /// <param name="pause"></param>
        public static void Pause(bool pause)
        {
            if (pause)
            {
                paused = true;
                MediaPlayer.Pause();
            }
            else
            {
                paused = false;
                MediaPlayer.Resume();
            }
        }

        /// <summary>
        /// Stop the music
        /// </summary>
        public static void Stop()
        {
            MediaPlayer.Stop();
        }

        /// <summary>
        /// Get or set the volume of the music
        /// </summary>
        public static float Volume
        {
            get { return normalVolume; }
            set
            {
                value = MathHelper.Clamp(value, 0f, 1f);
                normalVolume = value;
                MediaPlayer.Volume = normalVolume;
            }
        }

        /// <summary>
        /// Get or set the volume of the sound effects
        /// </summary>
        public static float FXVolume
        {
            get { return fxVolume; }
            set
            {
                value = MathHelper.Clamp(value, 0f, 1f);
                fxVolume = value;
                foreach (KeyValuePair<SoundEffectInstance, AudioEmitter> pair in sound3DDictionary)
                {
                    pair.Key.Volume = value;
                }
            }
        }

        public static void Mute()
        {
            if (muted)
            {
                muted = false;
                MediaPlayer.Volume = normalVolume;
                foreach (KeyValuePair<SoundEffectInstance, AudioEmitter> pair in sound3DDictionary)
                {
                    pair.Key.Resume();
                }
            }
            else
            {
                muted = true;
                MediaPlayer.Volume = 0;
                foreach (KeyValuePair<SoundEffectInstance, AudioEmitter> pair in sound3DDictionary)
                {
                    pair.Key.Pause();
                }
            }
        }
    }
}
