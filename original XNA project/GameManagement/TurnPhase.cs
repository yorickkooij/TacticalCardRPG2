using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System;
using GameManagement.GameObjects;

namespace GameManagement
{
    public class TurnPhase
    {
        protected bool exiting = false;
        public bool isExiting { get { return exiting; } }
        TurnPhase nextPhase;
        public TurnPhase NextPhase { get { return nextPhase; } }

        public virtual void Initialise(TurnPhase nextPhase)
        {
            this.nextPhase = nextPhase;
        }

        public virtual void Update(GameTime gameTime)
        {
        }
        /// <summary>
        /// Gets called when the turnphase manager makes this its current phase.
        /// </summary>
        public virtual void Activate()
        {
        }
        /// <summary>
        /// Gets called when the turnphase manager deactivates this phase.
        /// </summary>
        public virtual void Exit()
        {
            exiting = false;
        }

    }
}
