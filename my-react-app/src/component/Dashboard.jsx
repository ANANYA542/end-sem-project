import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PocketBase from "pocketbase";
import "./Dashboard.css";

const pb = new PocketBase("http://127.0.0.1:8090");

const Dashboard = () => {
  const navigate = useNavigate();
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [showComments, setShowComments] = useState({});

  useEffect(() => {
    const fetchIdeas = async () => {
      try {
        const records = await pb.collection("startup_ideas").getList(1, 50, {
          sort: "-created",
          expand: "likes,comments,user",
        });

        const validIdeas = records.items.map((idea) => ({
          id: idea.id,
          idea: idea.idea || "Untitled Idea",
          description: idea.description || "No description available",
          created: idea.created || new Date().toISOString(),
          likes: idea.expand?.likes || [],
          comments: idea.expand?.comments || [],
          user: idea.expand?.user || { name: "Anonymous" },
        }));

        setIdeas(validIdeas);
        setError(null);
      } catch (error) {
        console.error("Error fetching ideas:", error);
        setError("Failed to load ideas. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchIdeas();
  }, []);

  const handleLike = async (ideaId) => {
    try {
      const userId = pb.authStore.model?.id;
      if (!userId) {
        alert("Please log in to like ideas");
        return;
      }

      // Update UI immediately
      setIdeas((prevIdeas) =>
        prevIdeas.map((idea) => {
          if (idea.id === ideaId) {
            const hasLiked = idea.likes.some((like) => like.user === userId);
            if (hasLiked) {
              // Unlike - remove the like
              return {
                ...idea,
                likes: idea.likes.filter((like) => like.user !== userId),
              };
            } else {
              // Like - add a new like
              return {
                ...idea,
                likes: [...idea.likes, { user: userId }],
              };
            }
          }
          return idea;
        })
      );

      const idea = ideas.find((i) => i.id === ideaId);
      const hasLiked = idea.likes.some((like) => like.user === userId);

      if (hasLiked) {
        // Unlike
        const likeRecord = idea.likes.find((like) => like.user === userId);
        await pb.collection("likes").delete(likeRecord.id);
      } else {
        // Like
        await pb.collection("likes").create({
          idea: ideaId,
          user: userId,
        });
      }

      // Refresh ideas to ensure sync with database
      const records = await pb.collection("startup_ideas").getList(1, 50, {
        filter: `user = "${pb.authStore.model?.id}"`,
        sort: "-created",
        expand: "likes,comments",
      });

      setIdeas(
        records.items.map((idea) => ({
          id: idea.id,
          idea: idea.idea || "Untitled Idea",
          description: idea.description || "No description available",
          created: idea.created || new Date().toISOString(),
          likes: idea.expand?.likes || [],
          comments: idea.expand?.comments || [],
        }))
      );
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const handleComment = async (ideaId) => {
    try {
      const commentText = commentInputs[ideaId];
      if (!commentText.trim()) return;

      await pb.collection("comments").create({
        idea: ideaId,
        user: pb.authStore.model?.id,
        text: commentText,
      });

      // Clear comment input
      setCommentInputs((prev) => ({ ...prev, [ideaId]: "" }));

      // Refresh ideas to update comments
      const records = await pb.collection("startup_ideas").getList(1, 50, {
        filter: `user = "${pb.authStore.model?.id}"`,
        sort: "-created",
        expand: "likes,comments",
      });

      setIdeas(
        records.items.map((idea) => ({
          id: idea.id,
          idea: idea.idea || "Untitled Idea",
          description: idea.description || "No description available",
          created: idea.created || new Date().toISOString(),
          likes: idea.expand?.likes || [],
          comments: idea.expand?.comments || [],
        }))
      );
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const toggleComments = (ideaId) => {
    setShowComments((prev) => ({
      ...prev,
      [ideaId]: !prev[ideaId],
    }));
  };

  const handleCardClick = (idea) => {
    navigate("/output-card", {
      state: {
        analysis: `Description:\n${idea.description}\n\nPositives:\n${idea.positives}\n\nNegatives:\n${idea.negatives}\n\nHonest Verdict Tagline:\n"${idea.verdict}"`,
        userInput: idea.idea,
      },
    });
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading your ideas...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-message">
          <p>{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="retry-button"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <video
        className="dashboard-background-video"
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        preload="auto"
        src="https://cdn.pixabay.com/vimeo/328816816/Background%20-%2011089.mp4?width=1280&hash=0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c"
        onError={(e) => console.error("Video error:", e)}
      />
      <div className="dashboard-content">
        <h1 className="dashboard-title">Explore Ideas</h1>
        <div className="ideas-grid">
          {ideas.length === 0 ? (
            <div className="no-ideas">
              <p>No ideas have been shared yet.</p>
              <button
                onClick={() => navigate("/chat")}
                className="evaluate-button"
              >
                Be the First to Share
              </button>
            </div>
          ) : (
            ideas.map((idea) => (
              <div
                key={idea.id}
                className="idea-card"
                onClick={() => handleCardClick(idea)}
              >
                <div className="idea-header">
                  <h3 className="idea-title">{idea.idea}</h3>
                  <span className="idea-author">by {idea.user.name}</span>
                </div>
                <p className="idea-description">{idea.description}</p>
                <div className="idea-actions">
                  <div className="like-section">
                    <button
                      className="like-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(idea.id);
                      }}
                    >
                      {idea.likes.some(
                        (like) => like.user === pb.authStore.model?.id
                      )
                        ? "❤️"
                        : "🤍"}
                    </button>
                    <span className="like-count">{idea.likes.length}</span>
                  </div>
                  <button
                    className="comment-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleComments(idea.id);
                    }}
                  >
                    💬 {idea.comments.length}
                  </button>
                </div>
                <div className="idea-date">
                  Created: {new Date(idea.created).toLocaleDateString()}
                </div>
                {showComments[idea.id] && (
                  <div
                    className="comments-section"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="comments-list">
                      {idea.comments.map((comment, index) => (
                        <div key={index} className="comment">
                          <p className="comment-text">{comment.text}</p>
                          <span className="comment-date">
                            {new Date(comment.created).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                    {pb.authStore.model && (
                      <div className="comment-input">
                        <input
                          type="text"
                          value={commentInputs[idea.id] || ""}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({
                              ...prev,
                              [idea.id]: e.target.value,
                            }))
                          }
                          placeholder="Add a comment..."
                          onClick={(e) => e.stopPropagation()}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleComment(idea.id);
                          }}
                        >
                          Post
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
