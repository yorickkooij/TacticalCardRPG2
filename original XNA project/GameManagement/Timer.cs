using Microsoft.Xna.Framework;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace GameManagement
{
    /// <summary>
    /// Create a timer that calles a method when done (NO IT DOESENT ANYMORE)
    /// </summary>
    public class Timer
    {
        TimeSpan timeLeft, startTime;
        bool active = false, done = false;

        /// <summary>
        /// Create a new timer
        /// </summary>
        /// <param name="time">The time this timer should run</param>
        public Timer( TimeSpan time )
        {
            GameEnvironment.AddTimer(this);
            this.timeLeft = time;
            startTime = time;
        }

        /// <summary>
        /// Update this timer
        /// </summary>
        /// <param name="gameTime"></param>
        public void Update( GameTime gameTime )
        {
            if (done && active)
                active = false;
            if ( timeLeft.CompareTo(TimeSpan.Zero) > 0 && active )
            {
                timeLeft -= gameTime.ElapsedGameTime;
            }
            else if (active)
            {
                done = true;
            }
        }

        /// <summary>
        /// Activate or deactivate this timer
        /// </summary>
        public bool Active
        {
            get { return active; }
            set { active = value; }
        }

        /// <summary>
        /// Reset the timer
        /// </summary>
        public void Reset( )
        {
            timeLeft = startTime;
            done = false;
            active = true;
        }
        public void Finish()
        {
            timeLeft = TimeSpan.Zero;
        }
        public TimeSpan MaxTime
        {
            get { return startTime; }
        }

        public TimeSpan TimeLeft
        {
            get { return timeLeft; }
        }

        /// <summary>
        /// Get if the timer is done
        /// </summary>
        public bool Done
        {
            get { return done; }
        }

        public bool JustFinished
        {
            get { return done && active; }
        }
    }
}