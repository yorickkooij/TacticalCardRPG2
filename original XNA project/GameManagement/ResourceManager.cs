using System.Collections.Generic;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Media;
using Microsoft.Xna.Framework;

namespace GameManagement
{
    public class ResourceManager
    {
        protected ContentManager contentManager;
        protected Dictionary<string, object> resources;
        protected float normalVolume = 0.5f, volume = 0.5f, fadeTime = 500f;
        protected bool fadeUp, fade;
        protected string nextSong;

        public ResourceManager(ContentManager Content)
        {
            this.contentManager = Content;
            resources = new Dictionary<string, object>();
            MediaPlayer.Volume = normalVolume;
        }

        /// <summary>
        /// Gets the resource
        /// Usage:
        ///     T variable = getResource<T>(assetname);
        /// where T:
        /// 
        /// the way it works:
        ///     Let's say you need to load a spritefont, no big deal:
        ///     SpriteFont font = ResourceManager.getResource<SpriteFont>("Content/Fonts/debugFont);
        ///     and that's all you need to do.
        ///     
        /// This works by casting an object to a Dictionary, as this is WAAAY less reluctant than 
        /// having a list for EVERYTHING whilst you'd only need fonts. This way, you don't need
        /// to add a new method to load a model, but just do: ResourceManager.getResource<Model>("Content/Models/sphere")
        /// and THAT TOALLY WORKS!
        /// </summary>
        /// <remarks>
        /// It like, TOTALLY WORKS, AS I JUST TRIED SOMETHING... :)
        /// </remarks>
        /// <typeparam name="T">the type of the object you want to load (SpriteFont, Texture2D, Effect)</typeparam>
        /// <param name="assetName">The name of the asset</param>
        /// <returns>Returns the resource as T, with the given assetname</returns>
        public T getResource<T>(string assetName)
        {
            if (assetName == "") // if the asset name is empty, we throw an error
                throw new ContentLoadException("Assetname must not be empty");

            if (!this.resources.ContainsKey(typeof(T).Name)) // if the current resources dictionary doesn't containt the needed dictionary (for say, Sounds), create a new dictionary
                this.resources.Add(typeof(T).Name, new Dictionary<string, T>());

            Dictionary<string, T> dic = (Dictionary<string, T>)this.resources[typeof(T).Name];
            if (!dic.ContainsKey(assetName))
                dic[assetName] = contentManager.Load<T>(assetName);
            return dic[assetName];
        }

        public ContentManager Content
        {
            get { return contentManager; }
        }
    }
}